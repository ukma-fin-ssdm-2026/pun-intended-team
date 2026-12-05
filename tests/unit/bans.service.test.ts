// Written with the help of Claude
// The consumer of user.banned (UC-001 E3), over applications and matches kept in memory, so that running a job twice
// shows whether the second run changes anything.
import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import type { TransactionRunner } from '../../dist/core/common/transaction-runner.js';
import type { Transaction } from '../../dist/core/common/transaction.js';
import type { JobQueue } from '../../dist/core/jobs/adapters/job-queue.js';
import type { ApplicationsRepository } from '../../dist/core/matching/repositories/applications.repository.js';
import type { MatchesRepository } from '../../dist/core/matching/repositories/matches.repository.js';
import { BansService } from '../../dist/core/matching/services/bans.service.js';
import type { MatchingService } from '../../dist/core/matching/services/matching.service.js';
import type { NotificationsService } from '../../dist/core/notifications/services/notifications.service.js';
import type { NewNotification } from '../../dist/core/notifications/types/notification.js';
import type { Application, ApplicationStatus } from '../../dist/core/matching/types/application.js';
import { type MatchRecord, type MatchStatus, PENDING_STATUSES } from '../../dist/core/matching/types/match.js';
import { ACCOUNT_ID, OTHER_ACCOUNT_ID } from './fixtures/accounts.ts';
import { EVENT_ID } from './fixtures/catalog.ts';
import { NOW, useFixedClock } from './fixtures/clock.ts';
import { sessionAt, sessionsServiceOver, type StoredSession } from './fixtures/event-sessions.ts';

const TX = { transaction: true } as unknown as Transaction;
const OTHER_EVENT_ID = 'e0000000-0000-4000-8000-000000000002';
/** NOW is 12:00 in Kyiv on 15 October. */
const NEXT_WEEK = sessionAt('2026-10-22T19:00:00+03:00', 'ahead');
const LAST_WEEK = sessionAt('2026-10-08T19:00:00+03:00', 'past');

interface StoredMatch {
  id: string;
  applicationAId: string;
  applicationBId: string;
  status: string;
  cancelReason?: string;
}

interface World {
  sessions: StoredSession[];
  applications: Application[];
  matches: StoredMatch[];
  /** The events locked, in order; each lock is taken in a transaction of its own. */
  locked: string[];
  /** The event whose lock cannot be taken, so its transaction fails before it changes anything. */
  failOn?: string;
  inbox: NewNotification[];
}

function anApplication(
  id: string,
  sessionIds: string[],
  status: ApplicationStatus,
  userId = ACCOUNT_ID,
  eventId = EVENT_ID,
): Application {
  return {
    id,
    userId,
    eventId,
    sessionIds,
    desiredCompany: 'company',
    afterEventPlans: [],
    preferredGender: 'any',
    ageMin: 18,
    ageMax: null,
    status,
    createdAt: NOW.toISOString(),
  };
}

function aWorld(world: Omit<World, 'sessions' | 'locked' | 'inbox'>): World {
  return { sessions: [NEXT_WEEK, LAST_WEEK], locked: [], inbox: [], ...structuredClone(world) };
}

/** The banned user's application `a` and the other user's `b`, both on `day`, with a match in `status`. */
function aPairWithMatch(status: string, day = NEXT_WEEK.id): Omit<World, 'sessions' | 'locked' | 'inbox'> {
  return {
    applications: [anApplication('a', [day], 'paired'), anApplication('b', [day], 'paired', OTHER_ACCOUNT_ID)],
    matches: [{ id: 'm', applicationAId: 'a', applicationBId: 'b', status }],
  };
}

/** The consumer over `world`; every repository call inside a transaction must come with it. */
function makeService(world: World) {
  let lockedInThisTransaction: string | undefined;
  const underLock = (tx?: Transaction) => {
    assert.equal(tx, TX, 'called outside the transaction');
    assert.ok(lockedInThisTransaction, 'changed only under the event lock');
  };
  const applicationsRepository: Pick<ApplicationsRepository, 'findByUser' | 'findByUserAndEvent' | 'cancel'> = {
    findByUser: (userId, statuses) =>
      Promise.resolve(
        structuredClone(
          world.applications.filter((stored) => stored.userId === userId && statuses.includes(stored.status)),
        ),
      ),
    findByUserAndEvent: (userId, eventId, tx) => {
      underLock(tx);
      assert.equal(lockedInThisTransaction, eventId, 'read under the lock of its own event');
      return Promise.resolve(
        structuredClone(world.applications.filter((stored) => stored.userId === userId && stored.eventId === eventId)),
      );
    },
    cancel: (ids, from, tx) => {
      underLock(tx);
      for (const application of world.applications) {
        if (ids.includes(application.id) && from.includes(application.status)) {
          application.status = 'cancelled';
        }
      }
      return Promise.resolve();
    },
  };
  const returnToPool = (ids: string[]) => {
    for (const application of world.applications) {
      if (ids.includes(application.id) && application.status === 'paired') {
        application.status = 'in_pool';
      }
    }
  };
  const matchesRepository: Pick<
    MatchesRepository,
    'lockEvent' | 'findByApplications' | 'cancelPending' | 'cancelMutual'
  > = {
    lockEvent: (eventId, tx) => {
      assert.equal(tx, TX);
      if (eventId === world.failOn) {
        return Promise.reject(new Error(`The lock of ${eventId} timed out`));
      }
      lockedInThisTransaction = eventId;
      world.locked.push(eventId);
      return Promise.resolve();
    },
    findByApplications: (applicationIds, statuses, tx) => {
      underLock(tx);
      const application = (id: string) => structuredClone(world.applications.find((stored) => stored.id === id)!);
      return Promise.resolve(
        world.matches
          .filter(
            ({ applicationAId, applicationBId, status }) =>
              statuses.includes(status as MatchStatus) &&
              (applicationIds.includes(applicationAId) || applicationIds.includes(applicationBId)),
          )
          .map(
            (match) =>
              ({
                ...match,
                applicationA: application(match.applicationAId),
                applicationB: application(match.applicationBId),
              }) as unknown as MatchRecord,
          ),
      );
    },
    cancelPending: (applicationIds, reason, tx) => {
      underLock(tx);
      for (const match of world.matches) {
        const sides = [match.applicationAId, match.applicationBId];
        if (PENDING_STATUSES.includes(match.status as MatchStatus) && sides.some((id) => applicationIds.includes(id))) {
          Object.assign(match, { status: 'cancelled', cancelReason: reason });
          returnToPool(sides.filter((id) => !applicationIds.includes(id)));
        }
      }
      return Promise.resolve();
    },
    cancelMutual: (matches, reason, tx, options) => {
      underLock(tx);
      for (const match of matches) {
        const stored = world.matches.find(({ id }) => id === match.id)!;
        if (stored.status === 'mutual') {
          Object.assign(stored, { status: 'cancelled', cancelReason: reason });
        }
        if (options?.returnToPool !== false) {
          returnToPool([match.applicationAId, match.applicationBId]);
        }
      }
      return Promise.resolve();
    },
  };
  const notificationsService: Pick<NotificationsService, 'notifyMany'> = {
    notifyMany: (notifications, tx) => {
      underLock(tx);
      world.inbox.push(
        ...notifications.filter(({ dedupeKey }) => !world.inbox.some((told) => told.dedupeKey === dedupeKey)),
      );
      return Promise.resolve([]);
    },
  };
  const matchingService = { matchReturned: mock.fn<MatchingService['matchReturned']>(() => Promise.resolve()) };
  const transactions = {
    run: mock.fn<TransactionRunner['run']>(async (work) => {
      lockedInThisTransaction = undefined;
      return work(TX);
    }),
  };
  const jobs = { register: mock.fn<JobQueue['register']>() };
  const service = new BansService(
    jobs as unknown as JobQueue,
    transactions as TransactionRunner,
    sessionsServiceOver({ event: undefined, sessions: world.sessions }),
    applicationsRepository as ApplicationsRepository,
    matchesRepository as MatchesRepository,
    matchingService as unknown as MatchingService,
    notificationsService as NotificationsService,
  );
  return { service, jobs, matchingService };
}

const aJob = (userId = ACCOUNT_ID) => ({ id: 'job-1', name: 'user.banned', payload: { userId } });

/** The stored applications and matches, and who was told what about which match, as short lines. */
function stateOf(world: World) {
  return {
    applications: world.applications.map(({ id, status }) => `${id} ${status}`),
    matches: world.matches.map(
      ({ id, status, cancelReason }) => `${id} ${status}${cancelReason ? ` ${cancelReason}` : ''}`,
    ),
    inbox: world.inbox.map(
      ({ accountId, type, payload }) =>
        `${accountId === ACCOUNT_ID ? 'banned' : 'other'} ${type} ${String(payload.matchId)}`,
    ),
  };
}

/** The applications handed back to matching for open mode, per run. */
function returnedOf(matchingService: ReturnType<typeof makeService>['matchingService']): string[][] {
  return matchingService.matchReturned.mock.calls.map(({ arguments: [ids] }) => ids);
}

describe('BansService.handle', () => {
  useFixedClock();

  test('cancels an application waiting in the pool', async () => {
    const world = aWorld({ applications: [anApplication('a', [NEXT_WEEK.id], 'in_pool')], matches: [] });
    const { service, matchingService } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world), { applications: ['a cancelled'], matches: [], inbox: [] });
    assert.deepEqual(returnedOf(matchingService), [[]]);
  });

  test('cancels a paused application too', async () => {
    const world = aWorld({ applications: [anApplication('a', [NEXT_WEEK.id], 'paused')], matches: [] });
    const { service } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world).applications, ['a cancelled']);
  });

  for (const status of ['proposed', 'accepted_a', 'accepted_b']) {
    test(`cancels a ${status} proposal, tells the other user it is not a match and returns them to the pool`, async () => {
      const world = aWorld(aPairWithMatch(status));
      const { service, matchingService } = makeService(world);

      await service.handle(aJob(), NOW);

      assert.deepEqual(stateOf(world), {
        applications: ['a cancelled', 'b in_pool'],
        matches: ['m cancelled participant_banned'],
        inbox: ['other not_a_match m'],
      });
      assert.deepEqual(returnedOf(matchingService), [['b']]);
    });
  }

  test('cancels a mutual match with a day ahead, tells the other user and returns them to the pool', async () => {
    const world = aWorld(aPairWithMatch('mutual'));
    const { service, matchingService } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world), {
      applications: ['a cancelled', 'b in_pool'],
      matches: ['m cancelled participant_banned'],
      inbox: ['other match_cancelled m'],
    });
    assert.deepEqual(returnedOf(matchingService), [['b']]);
  });

  test('cancels a mutual match whose day has passed, but leaves the other application as it is and tells no one', async () => {
    const world = aWorld(aPairWithMatch('mutual', LAST_WEEK.id));
    const { service, matchingService } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world), {
      applications: ['a cancelled', 'b paired'],
      matches: ['m cancelled participant_banned'],
      inbox: [],
    });
    assert.deepEqual(returnedOf(matchingService), [[]]);
  });

  test('finds the banned user on either side of a match', async () => {
    const world = aWorld(aPairWithMatch('proposed'));
    world.applications[0]!.userId = OTHER_ACCOUNT_ID;
    world.applications[1]!.userId = ACCOUNT_ID;
    const { service, matchingService } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world).applications, ['a in_pool', 'b cancelled']);
    assert.deepEqual(stateOf(world).inbox, ['other not_a_match m']);
    assert.deepEqual(returnedOf(matchingService), [['a']]);
  });

  test('takes the lock of each event in a transaction of its own', async () => {
    const world = aWorld({
      applications: [
        anApplication('a', [NEXT_WEEK.id], 'in_pool'),
        anApplication('c', [NEXT_WEEK.id], 'in_pool', ACCOUNT_ID, OTHER_EVENT_ID),
      ],
      matches: [],
    });
    const { service } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(world.locked, [EVENT_ID, OTHER_EVENT_ID]);
    assert.deepEqual(stateOf(world).applications, ['a cancelled', 'c cancelled']);
  });

  test("leaves the other users' applications and ended ones alone", async () => {
    const world = aWorld({
      applications: [
        anApplication('a', [NEXT_WEEK.id], 'withdrawn'),
        anApplication('b', [NEXT_WEEK.id], 'in_pool', OTHER_ACCOUNT_ID),
      ],
      matches: [],
    });
    const { service } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world).applications, ['a withdrawn', 'b in_pool']);
    assert.deepEqual(world.locked, []);
  });

  test('returns the other users of each event to open mode once that event is done', async () => {
    const world = aWorld({
      applications: [
        anApplication('a', [NEXT_WEEK.id], 'paired'),
        anApplication('b', [NEXT_WEEK.id], 'paired', OTHER_ACCOUNT_ID),
        anApplication('c', [NEXT_WEEK.id], 'paired', ACCOUNT_ID, OTHER_EVENT_ID),
        anApplication('d', [NEXT_WEEK.id], 'paired', OTHER_ACCOUNT_ID, OTHER_EVENT_ID),
      ],
      matches: [
        { id: 'm1', applicationAId: 'a', applicationBId: 'b', status: 'proposed' },
        { id: 'm2', applicationAId: 'c', applicationBId: 'd', status: 'mutual' },
      ],
    });
    const { service, matchingService } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(returnedOf(matchingService), [['b'], ['d']]);
  });

  test('leaves no one behind when a later event fails and the job runs again', async () => {
    const world = aWorld({
      applications: [
        anApplication('a', [NEXT_WEEK.id], 'paired'),
        anApplication('b', [NEXT_WEEK.id], 'paired', OTHER_ACCOUNT_ID),
        anApplication('c', [NEXT_WEEK.id], 'in_pool', ACCOUNT_ID, OTHER_EVENT_ID),
      ],
      matches: [{ id: 'm', applicationAId: 'a', applicationBId: 'b', status: 'proposed' }],
      failOn: OTHER_EVENT_ID,
    });
    const { service, matchingService } = makeService(world);

    await assert.rejects(service.handle(aJob(), NOW), /timed out/);
    assert.deepEqual(returnedOf(matchingService), [['b']], 'the first event is done and its other user returned');

    world.failOn = undefined;
    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world).applications, ['a cancelled', 'b in_pool', 'c cancelled']);
    assert.deepEqual(returnedOf(matchingService), [['b'], []]);
  });

  // matching.md, rule 9: the two pick one of their shared days, so one still ahead keeps the match in play.
  test('counts a mutual match of several days as ahead while one shared day is ahead', async () => {
    const world = aWorld({
      applications: [
        anApplication('a', [LAST_WEEK.id, NEXT_WEEK.id], 'paired'),
        anApplication('b', [LAST_WEEK.id, NEXT_WEEK.id], 'paired', OTHER_ACCOUNT_ID),
      ],
      matches: [{ id: 'm', applicationAId: 'a', applicationBId: 'b', status: 'mutual' }],
    });
    const { service, matchingService } = makeService(world);

    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world).applications, ['a cancelled', 'b in_pool']);
    assert.deepEqual(returnedOf(matchingService), [['b']]);
  });

  test('changes nothing and tells no one again when the job runs again', async () => {
    const world = aWorld(aPairWithMatch('mutual'));
    const { service, matchingService } = makeService(world);

    await service.handle(aJob(), NOW);
    const after = stateOf(world);
    await service.handle(aJob(), NOW);

    assert.deepEqual(stateOf(world), after);
    assert.deepEqual(returnedOf(matchingService), [['b']], 'the second run finds no event left');
  });
});

describe('BansService.onModuleInit', () => {
  useFixedClock();

  test('registers the handler of user.banned, with the default retries', async () => {
    const world = aWorld({ applications: [anApplication('a', [NEXT_WEEK.id], 'in_pool')], matches: [] });
    const { service, jobs } = makeService(world);

    service.onModuleInit();

    const [name, handler, options] = jobs.register.mock.calls[0]!.arguments;
    assert.equal(name, 'user.banned');
    assert.equal(options, undefined);
    await handler(aJob());
    assert.deepEqual(stateOf(world).applications, ['a cancelled']);
  });
});
