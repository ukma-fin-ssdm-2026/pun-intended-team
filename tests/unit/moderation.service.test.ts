// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import { DomainError } from '../../dist/core/common/domain-error.js';
import type { Transaction } from '../../dist/core/common/transaction.js';
import type { TransactionRunner } from '../../dist/core/common/transaction-runner.js';
import type { EventsService } from '../../dist/core/catalog/services/events.service.js';
import type { OrganizationsService } from '../../dist/core/catalog/services/organizations.service.js';
import type { AccountsService } from '../../dist/core/identity/services/accounts.service.js';
import type { JobQueue } from '../../dist/core/jobs/adapters/job-queue.js';
import type { ListingsService } from '../../dist/core/listings/services/listings.service.js';
import type { Listing } from '../../dist/core/listings/types/listing.js';
import type { AuditLogRepository } from '../../dist/core/moderation/repositories/audit-log.repository.js';
import type { ReportCasesRepository } from '../../dist/core/moderation/repositories/report-cases.repository.js';
import { ModerationService } from '../../dist/core/moderation/services/moderation.service.js';
import type { ReportCaseRecord, ReportRecord } from '../../dist/core/moderation/types/report.js';
import type { NotificationsService } from '../../dist/core/notifications/services/notifications.service.js';
import type { ProfilesService } from '../../dist/core/profiles/services/profiles.service.js';
import type { ProfileSummary } from '../../dist/core/profiles/types/profile.js';
import { ACCOUNT_ID, OTHER_ACCOUNT_ID } from './fixtures/accounts.ts';
import { aJobQueue, enqueued } from './fixtures/jobs.ts';

const ADMIN_ID = 'a0000000-0000-4000-8000-000000000009';
const CASE_ID = 'c0000000-0000-4000-8000-000000000001';
const LISTING_ID = 'l0000000-0000-4000-8000-000000000001';
const REPORT_ID = 'r0000000-0000-4000-8000-000000000002';
const TX = {} as Transaction;

/** An open case on OTHER_ACCOUNT_ID with one report by ACCOUNT_ID. */
function aCase(overrides: Partial<ReportCaseRecord> = {}): ReportCaseRecord & { reports: ReportRecord[] } {
  return {
    id: CASE_ID,
    targetType: 'account',
    accountId: OTHER_ACCOUNT_ID,
    listingId: null,
    status: 'open',
    resolution: null,
    reportCount: 1,
    firstReportedAt: '2026-10-30T19:12:00.000Z',
    lastReportedAt: '2026-10-30T19:12:00.000Z',
    resolvedAt: null,
    reports: [
      {
        id: 'r0000000-0000-4000-8000-000000000001',
        reporterId: ACCOUNT_ID,
        reason: 'no_show',
        comment: null,
        reportedAt: '2026-10-30T19:12:00.000Z',
      },
    ],
    ...overrides,
  };
}

/** An open case on LISTING_ID, which OTHER_ACCOUNT_ID wrote. */
function aListingCase(overrides: Partial<ReportCaseRecord> = {}): ReturnType<typeof aCase> {
  return aCase({ targetType: 'listing', accountId: null, listingId: LISTING_ID, ...overrides });
}

/** An active listing by OTHER_ACCOUNT_ID. */
function aListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: LISTING_ID,
    authorId: OTHER_ACCOUNT_ID,
    categoryId: 'b0000000-0000-4000-8000-000000000001',
    eventId: null,
    title: 'Board games on Sunday',
    description: 'Looking for 2 or 3 people',
    date: '2026-11-15',
    status: 'active',
    ...overrides,
  };
}

/** Every dependency of ModerationService as a mock; a test changes only what it needs. */
function makeService() {
  const reportCasesRepository = {
    addAccountReport: mock.fn(() => Promise.resolve({ caseId: CASE_ID, reportId: REPORT_ID })),
    addListingReport: mock.fn(() => Promise.resolve({ caseId: CASE_ID, reportId: REPORT_ID })),
    findPage: mock.fn(),
    findById: mock.fn((): Promise<ReturnType<typeof aCase> | undefined> => Promise.resolve(aCase())),
    resolve: mock.fn(() => Promise.resolve(true)),
    countOpen: mock.fn(() => Promise.resolve(2)),
    findReportedPairs: mock.fn((): Promise<[string, string][]> => Promise.resolve([])),
  };
  const auditLogRepository = { record: mock.fn(() => Promise.resolve()) };
  const profilesService = {
    findAccountId: mock.fn((): Promise<string | undefined> => Promise.resolve(OTHER_ACCOUNT_ID)),
    getSummaries: mock.fn((): Promise<Map<string, ProfileSummary>> =>
      Promise.resolve(
        new Map([
          [OTHER_ACCOUNT_ID, { accountId: OTHER_ACCOUNT_ID, username: 'taras', displayName: 'Taras', photoId: null }],
        ]),
      ),
    ),
  };
  const accountsService = {
    ban: mock.fn<(accountId: string, tx: Transaction) => Promise<void>>(() => Promise.resolve()),
    endSessions: mock.fn<(accountId: string) => Promise<void>>(() => Promise.resolve()),
    findStanding: mock.fn(() => Promise.resolve({ role: 'user', status: 'active' })),
    findBanned: mock.fn((): Promise<string[]> => Promise.resolve([])),
  };
  const listingsService = {
    findByIds: mock.fn((ids: string[]): Promise<Listing[]> => Promise.resolve(ids.length > 0 ? [aListing()] : [])),
    removeReported: mock.fn(() => Promise.resolve()),
    removeAllOf: mock.fn<(authorId: string) => Promise<void>>(() => Promise.resolve()),
  };
  const organizationsService = { revoke: mock.fn<(accountId: string) => Promise<void>>(() => Promise.resolve()) };
  const eventsService = {
    cancelAllOf: mock.fn<(organizationId: string) => Promise<void>>(() => Promise.resolve()),
  };
  const jobs = aJobQueue();
  const notificationsService = { notify: mock.fn(() => Promise.resolve(undefined)) };
  const transactions = { run: mock.fn((work: (tx: Transaction) => Promise<unknown>) => work(TX)) };

  const service = new ModerationService(
    reportCasesRepository as unknown as ReportCasesRepository,
    auditLogRepository as unknown as AuditLogRepository,
    profilesService as unknown as ProfilesService,
    accountsService as unknown as AccountsService,
    listingsService as unknown as ListingsService,
    organizationsService as unknown as OrganizationsService,
    eventsService as unknown as EventsService,
    notificationsService as unknown as NotificationsService,
    transactions as unknown as TransactionRunner,
    jobs as unknown as JobQueue,
  );
  return {
    service,
    reportCasesRepository,
    auditLogRepository,
    profilesService,
    accountsService,
    listingsService,
    organizationsService,
    eventsService,
    notificationsService,
    jobs,
  };
}

function isDomainError(code: string, field?: string) {
  return (error: unknown) => error instanceof DomainError && error.code === code && error.field === field;
}

describe('ModerationService.report', () => {
  test('adds the report to the reported account, with an empty comment stored as none', async () => {
    const { service, reportCasesRepository } = makeService();

    await service.report(ACCOUNT_ID, { username: 'taras', reason: 'fake_profile', comment: '' });

    assert.deepEqual(reportCasesRepository.addAccountReport.mock.calls[0]?.arguments, [
      OTHER_ACCOUNT_ID,
      { reporterId: ACCOUNT_ID, reason: 'fake_profile', comment: null },
      TX,
    ]);
  });

  // SAFE-003
  test('tells the reporter the report was received, in the transaction that stores it', async () => {
    const { service, notificationsService } = makeService();

    await service.report(ACCOUNT_ID, { username: 'taras', reason: 'no_show' });

    assert.deepEqual(notificationsService.notify.mock.calls[0]?.arguments, [
      ACCOUNT_ID,
      'report_received',
      {},
      `report_received:${REPORT_ID}`,
      TX,
    ]);
  });

  test('tells the reporter of every report, also of another one on the same case', async () => {
    const { service, reportCasesRepository, notificationsService } = makeService();
    const secondReportId = 'r0000000-0000-4000-8000-000000000003';
    reportCasesRepository.addAccountReport.mock.mockImplementationOnce(
      () => Promise.resolve({ caseId: CASE_ID, reportId: secondReportId }),
      1,
    );

    await service.report(ACCOUNT_ID, { username: 'taras', reason: 'no_show' });
    await service.report(ACCOUNT_ID, { username: 'taras', reason: 'no_show', comment: 'More details' });

    assert.deepEqual(
      notificationsService.notify.mock.calls.map(({ arguments: [, , , dedupeKey] }) => dedupeKey),
      [`report_received:${REPORT_ID}`, `report_received:${secondReportId}`],
    );
  });

  test('records who reported whom, without the comment', async () => {
    const { service, auditLogRepository } = makeService();

    await service.report(ACCOUNT_ID, { username: 'taras', reason: 'no_show', comment: 'Private details' });

    assert.deepEqual(auditLogRepository.record.mock.calls[0]?.arguments, [
      {
        actorId: ACCOUNT_ID,
        action: 'report.create',
        targetType: 'account',
        targetId: OTHER_ACCOUNT_ID,
        result: 'created',
      },
    ]);
  });

  test('stores no report on a banned user and does not tell the reporter', async () => {
    const { service, accountsService, reportCasesRepository, auditLogRepository } = makeService();
    accountsService.findStanding.mock.mockImplementation(() => Promise.resolve({ role: 'user', status: 'banned' }));

    await service.report(ACCOUNT_ID, { username: 'taras', reason: 'other' });

    assert.equal(reportCasesRepository.addAccountReport.mock.callCount(), 0);
    assert.equal(auditLogRepository.record.mock.calls[0]?.arguments[0].result, 'ignored: account not active');
  });

  // SAFE-003: the reporter is told as for any report, so whether a notification comes does not give the ban away.
  test('still tells the reporter the report was received when the user is banned', async () => {
    const { service, accountsService, notificationsService } = makeService();
    accountsService.findStanding.mock.mockImplementation(() => Promise.resolve({ role: 'user', status: 'banned' }));

    await service.report(ACCOUNT_ID, { username: 'taras', reason: 'other' });
    await service.report(ACCOUNT_ID, { username: 'taras', reason: 'other' });

    const calls = notificationsService.notify.mock.calls.map(({ arguments: args }) => args);
    assert.deepEqual(
      calls.map(([accountId, type, payload]) => [accountId, type, payload]),
      [
        [ACCOUNT_ID, 'report_received', {}],
        [ACCOUNT_ID, 'report_received', {}],
      ],
    );
    assert.ok(calls.every(([, , , dedupeKey]) => dedupeKey.startsWith('report_received:')));
    assert.notEqual(calls[0]?.[3], calls[1]?.[3]);
  });

  test('rejects a username no profile has and stores nothing', async () => {
    const { service, profilesService, reportCasesRepository } = makeService();
    profilesService.findAccountId.mock.mockImplementation(() => Promise.resolve(undefined));

    await assert.rejects(
      service.report(ACCOUNT_ID, { username: 'nobody', reason: 'other' }),
      isDomainError('REFERENCE_NOT_FOUND', 'username'),
    );
    assert.equal(reportCasesRepository.addAccountReport.mock.callCount(), 0);
  });

  test('rejects reporting yourself and stores nothing', async () => {
    const { service, profilesService, reportCasesRepository } = makeService();
    profilesService.findAccountId.mock.mockImplementation(() => Promise.resolve(ACCOUNT_ID));

    await assert.rejects(
      service.report(ACCOUNT_ID, { username: 'me', reason: 'other' }),
      isDomainError('CANNOT_REPORT_SELF', 'username'),
    );
    assert.equal(reportCasesRepository.addAccountReport.mock.callCount(), 0);
  });

  for (const [title, accountId] of [
    ['an unknown username', undefined],
    ['your own username', ACCOUNT_ID],
  ] as const) {
    test(`notifies no one when the report names ${title}`, async () => {
      const { service, profilesService, notificationsService } = makeService();
      profilesService.findAccountId.mock.mockImplementation(() => Promise.resolve(accountId));

      await assert.rejects(service.report(ACCOUNT_ID, { username: 'someone', reason: 'other' }));

      assert.equal(notificationsService.notify.mock.callCount(), 0);
    });
  }
});

// FR-028
describe('ModerationService.reportListing', () => {
  test('adds the report to the listing, with an empty comment stored as none, and records it', async () => {
    const { service, reportCasesRepository, auditLogRepository } = makeService();

    await service.reportListing(ACCOUNT_ID, { listingId: LISTING_ID, reason: 'other', comment: '' });

    assert.deepEqual(reportCasesRepository.addListingReport.mock.calls[0]?.arguments, [
      LISTING_ID,
      { reporterId: ACCOUNT_ID, reason: 'other', comment: null },
      TX,
    ]);
    assert.deepEqual(auditLogRepository.record.mock.calls[0]?.arguments, [
      { actorId: ACCOUNT_ID, action: 'report.create', targetType: 'listing', targetId: LISTING_ID, result: 'created' },
    ]);
  });

  // SAFE-003
  test('tells the reporter the report was received, in the transaction that stores it', async () => {
    const { service, notificationsService } = makeService();

    await service.reportListing(ACCOUNT_ID, { listingId: LISTING_ID, reason: 'other' });

    assert.deepEqual(notificationsService.notify.mock.calls[0]?.arguments, [
      ACCOUNT_ID,
      'report_received',
      {},
      `report_received:${REPORT_ID}`,
      TX,
    ]);
  });

  for (const [title, listings] of [
    ['an unknown listing', []],
    ['a removed listing', [aListing({ status: 'removed' })]],
  ] as const) {
    test(`rejects ${title} and stores nothing`, async () => {
      const { service, listingsService, reportCasesRepository } = makeService();
      listingsService.findByIds.mock.mockImplementation(() => Promise.resolve([...listings]));

      await assert.rejects(
        service.reportListing(ACCOUNT_ID, { listingId: LISTING_ID, reason: 'other' }),
        isDomainError('REFERENCE_NOT_FOUND', 'listingId'),
      );
      assert.equal(reportCasesRepository.addListingReport.mock.callCount(), 0);
    });
  }

  test('rejects reporting your own listing and stores nothing', async () => {
    const { service, reportCasesRepository } = makeService();

    await assert.rejects(
      service.reportListing(OTHER_ACCOUNT_ID, { listingId: LISTING_ID, reason: 'other' }),
      isDomainError('CANNOT_REPORT_SELF', 'listingId'),
    );
    assert.equal(reportCasesRepository.addListingReport.mock.callCount(), 0);
  });

  for (const [title, reporterId, listings] of [
    ['an unknown listing', ACCOUNT_ID, []],
    ['your own listing', OTHER_ACCOUNT_ID, [aListing()]],
  ] as const) {
    test(`notifies no one when the report names ${title}`, async () => {
      const { service, listingsService, notificationsService } = makeService();
      listingsService.findByIds.mock.mockImplementation(() => Promise.resolve([...listings]));

      await assert.rejects(service.reportListing(reporterId, { listingId: LISTING_ID, reason: 'other' }));

      assert.equal(notificationsService.notify.mock.callCount(), 0);
    });
  }
});

describe('ModerationService.getCase', () => {
  test('shows a listing case with the listing and its author', async () => {
    const { service, reportCasesRepository } = makeService();
    reportCasesRepository.findById.mock.mockImplementation(() => Promise.resolve(aListingCase()));

    const found = await service.getCase(CASE_ID);

    assert.equal(found.targetType, 'listing');
    assert.deepEqual(found.account, { id: OTHER_ACCOUNT_ID, username: 'taras', displayName: 'Taras' });
    assert.deepEqual(found.listing, {
      id: LISTING_ID,
      title: 'Board games on Sunday',
      description: 'Looking for 2 or 3 people',
      date: '2026-11-15',
      status: 'active',
    });
  });

  test('shows no listing in an account case', async () => {
    const { service } = makeService();

    assert.equal((await service.getCase(CASE_ID)).listing, null);
  });

  test('shows a reporter without a profile with no username', async () => {
    const { service } = makeService();

    const found = await service.getCase(CASE_ID);

    assert.deepEqual(found.account, { id: OTHER_ACCOUNT_ID, username: 'taras', displayName: 'Taras' });
    assert.deepEqual(found.reports[0]?.reporter, { id: ACCOUNT_ID, username: null, displayName: null });
  });

  test('answers NOT_FOUND to an unknown case', async () => {
    const { service, reportCasesRepository } = makeService();
    reportCasesRepository.findById.mock.mockImplementation(() => Promise.resolve(undefined));

    await assert.rejects(service.getCase(CASE_ID), isDomainError('NOT_FOUND'));
  });
});

describe('ModerationService.ban', () => {
  test('resolves the case, bans the reported account and records who did it', async () => {
    const { service, reportCasesRepository, accountsService, auditLogRepository } = makeService();

    await service.ban(CASE_ID, ADMIN_ID);

    assert.deepEqual(reportCasesRepository.resolve.mock.calls[0]?.arguments.slice(0, 3), [CASE_ID, 'banned', ADMIN_ID]);
    assert.deepEqual(accountsService.ban.mock.calls[0]?.arguments, [OTHER_ACCOUNT_ID, TX]);
    assert.deepEqual(accountsService.endSessions.mock.calls[0]?.arguments, [OTHER_ACCOUNT_ID]);
    assert.deepEqual(auditLogRepository.record.mock.calls[0]?.arguments, [
      { actorId: ADMIN_ID, action: 'account.ban', targetType: 'account', targetId: OTHER_ACCOUNT_ID, result: 'banned' },
    ]);
  });

  // UC-001 E3: matching ends the banned user's applications and matches when it takes the job.
  test('tells matching in the transaction of the ban', async () => {
    const { service, jobs } = makeService();

    await service.ban(CASE_ID, ADMIN_ID);

    assert.deepEqual(enqueued(jobs), [['user.banned', { userId: OTHER_ACCOUNT_ID }, TX]]);
  });

  test("removes the banned user's listings, revokes their organization and cancels its events", async () => {
    const { service, listingsService, organizationsService, eventsService } = makeService();

    await service.ban(CASE_ID, ADMIN_ID);

    assert.deepEqual(listingsService.removeAllOf.mock.calls[0]?.arguments, [OTHER_ACCOUNT_ID]);
    assert.deepEqual(organizationsService.revoke.mock.calls[0]?.arguments, [OTHER_ACCOUNT_ID]);
    assert.deepEqual(eventsService.cancelAllOf.mock.calls[0]?.arguments, [OTHER_ACCOUNT_ID]);
  });

  test('bans no one when the case was dismissed in the meantime, and records the refusal', async () => {
    const { service, reportCasesRepository, accountsService, auditLogRepository } = makeService();
    reportCasesRepository.resolve.mock.mockImplementation(() => Promise.resolve(false));
    reportCasesRepository.findById.mock.mockImplementation(() =>
      Promise.resolve(aCase({ status: 'resolved', resolution: 'dismissed' })),
    );

    await assert.rejects(service.ban(CASE_ID, ADMIN_ID), isDomainError('CONFLICT'));
    assert.equal(accountsService.ban.mock.callCount(), 0);
    assert.equal(auditLogRepository.record.mock.calls[0]?.arguments[0].result, 'refused: already resolved');
  });

  test('bans again on a case already resolved as banned, so a ban that failed halfway can be retried', async () => {
    const { service, reportCasesRepository, accountsService, jobs, eventsService } = makeService();
    reportCasesRepository.resolve.mock.mockImplementation(() => Promise.resolve(false));
    reportCasesRepository.findById.mock.mockImplementation(() =>
      Promise.resolve(aCase({ status: 'resolved', resolution: 'banned' })),
    );

    await service.ban(CASE_ID, ADMIN_ID);

    assert.deepEqual(accountsService.ban.mock.calls[0]?.arguments, [OTHER_ACCOUNT_ID, TX]);
    assert.deepEqual(enqueued(jobs), [['user.banned', { userId: OTHER_ACCOUNT_ID }, TX]]);
    assert.equal(eventsService.cancelAllOf.mock.callCount(), 1);
  });

  test('refuses to ban an administrator and leaves the case open', async () => {
    const { service, accountsService, reportCasesRepository } = makeService();
    accountsService.findStanding.mock.mockImplementation(() => Promise.resolve({ role: 'admin', status: 'active' }));

    await assert.rejects(service.ban(CASE_ID, ADMIN_ID), isDomainError('CANNOT_BAN_ADMIN'));
    assert.equal(reportCasesRepository.resolve.mock.callCount(), 0);
    assert.equal(accountsService.ban.mock.callCount(), 0);
  });

  test('refuses a listing case, which is resolved by removing the listing', async () => {
    const { service, reportCasesRepository, accountsService, auditLogRepository } = makeService();
    reportCasesRepository.findById.mock.mockImplementation(() => Promise.resolve(aListingCase()));

    await assert.rejects(service.ban(CASE_ID, ADMIN_ID), isDomainError('CONFLICT'));
    assert.equal(reportCasesRepository.resolve.mock.callCount(), 0);
    assert.equal(accountsService.ban.mock.callCount(), 0);
    assert.equal(auditLogRepository.record.mock.calls[0]?.arguments[0].result, 'refused: listing case');
  });

  test('refuses a case about the administrator themselves', async () => {
    const { service, reportCasesRepository } = makeService();

    await assert.rejects(service.ban(CASE_ID, OTHER_ACCOUNT_ID), isDomainError('CANNOT_RESOLVE_OWN_CASE'));
    await assert.rejects(service.dismiss(CASE_ID, OTHER_ACCOUNT_ID), isDomainError('CANNOT_RESOLVE_OWN_CASE'));
    assert.equal(reportCasesRepository.resolve.mock.callCount(), 0);
  });
});

describe('ModerationService.dismiss', () => {
  test('resolves the case without banning anyone and records who dismissed it', async () => {
    const { service, reportCasesRepository, accountsService, auditLogRepository } = makeService();

    await service.dismiss(CASE_ID, ADMIN_ID);

    assert.equal(reportCasesRepository.resolve.mock.calls[0]?.arguments[1], 'dismissed');
    assert.equal(accountsService.ban.mock.callCount(), 0);
    assert.deepEqual(auditLogRepository.record.mock.calls[0]?.arguments, [
      {
        actorId: ADMIN_ID,
        action: 'report_case.dismiss',
        targetType: 'report_case',
        targetId: CASE_ID,
        result: 'dismissed',
      },
    ]);
  });
});

// FR-028
describe('ModerationService.removeListing', () => {
  test('resolves the case as removed, removes the listing and records who did it', async () => {
    const { service, reportCasesRepository, listingsService, auditLogRepository } = makeService();
    reportCasesRepository.findById.mock.mockImplementation(() => Promise.resolve(aListingCase()));

    await service.removeListing(CASE_ID, ADMIN_ID);

    assert.deepEqual(reportCasesRepository.resolve.mock.calls[0]?.arguments.slice(0, 3), [
      CASE_ID,
      'removed',
      ADMIN_ID,
    ]);
    assert.deepEqual(listingsService.removeReported.mock.calls[0]?.arguments, [LISTING_ID]);
    assert.deepEqual(auditLogRepository.record.mock.calls[0]?.arguments, [
      { actorId: ADMIN_ID, action: 'listing.remove', targetType: 'listing', targetId: LISTING_ID, result: 'removed' },
    ]);
  });

  test('removes again on a case already resolved as removed, so a removal that failed halfway can be retried', async () => {
    const { service, reportCasesRepository, listingsService } = makeService();
    reportCasesRepository.resolve.mock.mockImplementation(() => Promise.resolve(false));
    reportCasesRepository.findById.mock.mockImplementation(() =>
      Promise.resolve(aListingCase({ status: 'resolved', resolution: 'removed' })),
    );

    await service.removeListing(CASE_ID, ADMIN_ID);

    assert.deepEqual(listingsService.removeReported.mock.calls[0]?.arguments, [LISTING_ID]);
  });

  test('removes nothing when the case was dismissed in the meantime, and records the refusal', async () => {
    const { service, reportCasesRepository, listingsService, auditLogRepository } = makeService();
    reportCasesRepository.resolve.mock.mockImplementation(() => Promise.resolve(false));
    reportCasesRepository.findById.mock.mockImplementation(() =>
      Promise.resolve(aListingCase({ status: 'resolved', resolution: 'dismissed' })),
    );

    await assert.rejects(service.removeListing(CASE_ID, ADMIN_ID), isDomainError('CONFLICT'));
    assert.equal(listingsService.removeReported.mock.callCount(), 0);
    assert.equal(auditLogRepository.record.mock.calls[0]?.arguments[0].result, 'refused: already resolved');
  });

  test('refuses an account case, which has no listing', async () => {
    const { service, reportCasesRepository, listingsService, auditLogRepository } = makeService();

    await assert.rejects(service.removeListing(CASE_ID, ADMIN_ID), isDomainError('CONFLICT'));
    assert.equal(reportCasesRepository.resolve.mock.callCount(), 0);
    assert.equal(listingsService.removeReported.mock.callCount(), 0);
    assert.equal(auditLogRepository.record.mock.calls[0]?.arguments[0].result, 'refused: account case');
  });

  test('refuses a case about a listing of the administrator themselves', async () => {
    const { service, reportCasesRepository, listingsService } = makeService();
    reportCasesRepository.findById.mock.mockImplementation(() => Promise.resolve(aListingCase()));

    await assert.rejects(service.removeListing(CASE_ID, OTHER_ACCOUNT_ID), isDomainError('CANNOT_RESOLVE_OWN_CASE'));
    assert.equal(reportCasesRepository.resolve.mock.callCount(), 0);
    assert.equal(listingsService.removeReported.mock.callCount(), 0);
  });
});

describe('ModerationService.exclusionsFor', () => {
  const BANNED_ID = 'a0000000-0000-4000-8000-000000000003';

  // FR-020
  test('gives the pairs where one user reported the other and the banned users', async () => {
    const { service, reportCasesRepository, accountsService } = makeService();
    reportCasesRepository.findReportedPairs.mock.mockImplementation(() =>
      Promise.resolve([[ACCOUNT_ID, OTHER_ACCOUNT_ID]]),
    );
    accountsService.findBanned.mock.mockImplementation(() => Promise.resolve([BANNED_ID]));

    const exclusions = await service.exclusionsFor([ACCOUNT_ID, OTHER_ACCOUNT_ID, BANNED_ID]);

    assert.deepEqual(exclusions, { reported: [[ACCOUNT_ID, OTHER_ACCOUNT_ID]], banned: [BANNED_ID] });
  });

  test('asks about each user once when the pool lists one twice, in the caller’s transaction', async () => {
    const { service, reportCasesRepository, accountsService } = makeService();
    const tx = {} as Transaction;

    await service.exclusionsFor([ACCOUNT_ID, OTHER_ACCOUNT_ID, ACCOUNT_ID], tx);

    assert.deepEqual(reportCasesRepository.findReportedPairs.mock.calls[0]?.arguments, [
      [ACCOUNT_ID, OTHER_ACCOUNT_ID],
      tx,
    ]);
    assert.deepEqual(accountsService.findBanned.mock.calls[0]?.arguments, [[ACCOUNT_ID, OTHER_ACCOUNT_ID], tx]);
  });
});
