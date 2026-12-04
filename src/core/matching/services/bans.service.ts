// Written with the help of Claude
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { EventSessionsService } from '../../catalog/services/event-sessions.service.ts';
import { TransactionRunner } from '../../common/transaction-runner.ts';
import type { Transaction } from '../../common/transaction.ts';
import { JobQueue } from '../../jobs/adapters/job-queue.ts';
import type { Job } from '../../jobs/types/job.ts';
import { USER_BANNED_JOB, type UserBannedPayload } from '../../jobs/types/user-banned.ts';
import { NotificationsService } from '../../notifications/services/notifications.service.ts';
import { ApplicationsRepository } from '../repositories/applications.repository.ts';
import { MatchesRepository } from '../repositories/matches.repository.ts';
import { ACTIVE_STATUSES } from '../types/application.ts';
import { type MatchRecord, PENDING_STATUSES } from '../types/match.ts';
import { matchNotifications } from './match-notifications.ts';
import { MatchingService } from './matching.service.ts';
import { isDayAhead, sharedDays } from './shared-days.ts';

/**
 * What a ban means for matching (matching.md, rule 11). Consumes `user.banned`: the banned user's active applications
 * are cancelled, and their pending proposals and mutual matches with `participant_banned`, so their contacts are never
 * shown again. The other user of each is told and returns to the pool, unless their mutual match has no shared day
 * ahead: that one only loses the contacts. Nobody is told of the ban itself.
 */
@Injectable()
export class BansService implements OnModuleInit {
  constructor(
    private readonly jobs: JobQueue,
    private readonly transactions: TransactionRunner,
    private readonly eventSessionsService: EventSessionsService,
    private readonly applicationsRepository: ApplicationsRepository,
    private readonly matchesRepository: MatchesRepository,
    private readonly matchingService: MatchingService,
    private readonly notificationsService: NotificationsService,
  ) {}

  onModuleInit(): void {
    this.jobs.register<UserBannedPayload>(USER_BANNED_JOB, (job) => this.handle(job));
  }

  /**
   * One event at a time, each under its own lock (matching.md, rule 7), so no transaction holds the locks of many
   * events. Safe to run twice: a second run finds no active application left. The users returned to the pool are
   * matched in open mode as soon as their event commits, as after a decline, so a retry after a later event failed
   * leaves none of them behind.
   */
  async handle({ payload: { userId } }: Job<UserBannedPayload>, now = new Date()): Promise<void> {
    const eventIds = new Set(
      (await this.applicationsRepository.findByUser(userId, ACTIVE_STATUSES)).map(({ eventId }) => eventId),
    );
    for (const eventId of eventIds) {
      const returned = await this.transactions.run(async (tx) => {
        await this.matchesRepository.lockEvent(eventId, tx);
        return this.endAtEvent(userId, eventId, now, tx);
      });
      await this.matchingService.matchReturned(returned);
    }
  }

  /** Ends the user's application at the event with its matches; gives the other side's applications now in the pool. */
  private async endAtEvent(userId: string, eventId: string, now: Date, tx: Transaction): Promise<string[]> {
    const ids = (await this.applicationsRepository.findByUserAndEvent(userId, eventId, tx))
      .filter(({ status }) => ACTIVE_STATUSES.includes(status))
      .map(({ id }) => id);
    if (ids.length === 0) {
      return [];
    }
    const pending = await this.matchesRepository.findByApplications(ids, PENDING_STATUSES, tx);
    const mutual = await this.matchesRepository.findByApplications(ids, ['mutual'], tx);
    const ahead = await this.withDayAhead(mutual, now, tx);
    const inPlay = mutual.filter(({ id }) => ahead.has(id));
    const past = mutual.filter(({ id }) => !ahead.has(id));

    await this.applicationsRepository.cancel(ids, ACTIVE_STATUSES, tx);
    await this.matchesRepository.cancelPending(ids, 'participant_banned', tx);
    await this.matchesRepository.cancelMutual(inPlay, 'participant_banned', tx);
    // The two have met or missed their day: the contacts go, the other's application stays as it is.
    await this.matchesRepository.cancelMutual(past, 'participant_banned', tx, { returnToPool: false });

    const otherOf = (match: MatchRecord) =>
      ids.includes(match.applicationAId) ? match.applicationB : match.applicationA;
    // A proposal ends as a decline would, with no reason given; a mutual match is called off.
    await this.notificationsService.notifyMany(
      [
        ...pending.flatMap((match) => matchNotifications('not_a_match', match, [otherOf(match).userId])),
        ...inPlay.flatMap((match) => matchNotifications('match_cancelled', match, [otherOf(match).userId])),
      ],
      tx,
    );
    return [...pending, ...inPlay].map((match) => otherOf(match).id);
  }

  /** The ids of the matches with a shared day still in play. */
  private async withDayAhead(matches: MatchRecord[], now: Date, tx: Transaction): Promise<Set<string>> {
    if (matches.length === 0) {
      return new Set();
    }
    const shared = new Map(
      matches.map((match) => [match.id, sharedDays(match.applicationA.sessionIds, match.applicationB.sessionIds)]),
    );
    const sessions = await this.eventSessionsService.getByIds([...new Set([...shared.values()].flat())], tx);
    return new Set(
      matches
        .filter(({ id }) => shared.get(id)!.some((sessionId) => isDayAhead(sessions.get(sessionId), now)))
        .map(({ id }) => id),
    );
  }
}
