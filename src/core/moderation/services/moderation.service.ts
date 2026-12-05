// Written with the help of Claude
import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.ts';
import type { Page, PageRequest } from '../../common/page.ts';
import type { Transaction } from '../../common/transaction.ts';
import { TransactionRunner } from '../../common/transaction-runner.ts';
import { EventsService } from '../../catalog/services/events.service.ts';
import { OrganizationsService } from '../../catalog/services/organizations.service.ts';
import { AccountsService } from '../../identity/services/accounts.service.ts';
import { JobQueue } from '../../jobs/adapters/job-queue.ts';
import { AuditAction, type AuditResult, type AuditTarget } from '../../jobs/types/audit-record.ts';
import { USER_BANNED_JOB, type UserBannedPayload } from '../../jobs/types/user-banned.ts';
import { ListingsService } from '../../listings/services/listings.service.ts';
import type { Listing } from '../../listings/types/listing.ts';
import { NotificationsService } from '../../notifications/services/notifications.service.ts';
import { ProfilesService } from '../../profiles/services/profiles.service.ts';
import { AuditLogRepository } from '../repositories/audit-log.repository.ts';
import { ReportCasesRepository } from '../repositories/report-cases.repository.ts';
import type {
  CaseAccount,
  MatchingExclusions,
  NewListingReport,
  NewReport,
  ReportCase,
  ReportCaseDetails,
  ReportCaseRecord,
  ReportCaseStatus,
} from '../types/report.ts';

/** The actions that resolve a report case. */
type CaseAction = typeof AuditAction.Ban | typeof AuditAction.ListingRemove | typeof AuditAction.CaseDismiss;

@Injectable()
export class ModerationService {
  constructor(
    private readonly reportCasesRepository: ReportCasesRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly profilesService: ProfilesService,
    private readonly accountsService: AccountsService,
    private readonly listingsService: ListingsService,
    private readonly organizationsService: OrganizationsService,
    private readonly eventsService: EventsService,
    private readonly notificationsService: NotificationsService,
    private readonly transactions: TransactionRunner,
    private readonly jobs: JobQueue,
  ) {}

  /** Reports a user by username (FR-025); repeated reports on one user join its open case (FR-026). */
  async report(reporterId: string, { username, reason, comment }: NewReport): Promise<void> {
    const accountId = await this.profilesService.findAccountId(username);
    if (!accountId) {
      throw new DomainError('REFERENCE_NOT_FOUND', 'No user has this username', 'username');
    }
    if (accountId === reporterId) {
      throw new DomainError('CANNOT_REPORT_SELF', 'You cannot report yourself', 'username');
    }
    // A banned user has nothing left to review. The reporter is told as for any report, so a ban stays private; with no
    // report stored, the notification gets a key of its own.
    if ((await this.accountsService.findStanding(accountId))?.status !== 'active') {
      await this.transactions.run((tx) => this.notifyReceived(reporterId, randomUUID(), tx));
      await this.audit(reporterId, AuditAction.ReportCreate, 'account', accountId, 'ignored: account not active');
      return;
    }
    await this.transactions.run(async (tx) => {
      const { reportId } = await this.reportCasesRepository.addAccountReport(
        accountId,
        { reporterId, reason, comment: comment || null },
        tx,
      );
      await this.notifyReceived(reporterId, reportId, tx);
    });
    await this.audit(reporterId, AuditAction.ReportCreate, 'account', accountId, 'created');
  }

  /** Reports someone else's listing (FR-028); repeated reports on one listing join its open case (FR-026). */
  async reportListing(reporterId: string, { listingId, reason, comment }: NewListingReport): Promise<void> {
    const [listing] = await this.listingsService.findByIds([listingId]);
    if (listing?.status !== 'active') {
      throw new DomainError('REFERENCE_NOT_FOUND', 'No listing has this id', 'listingId');
    }
    if (listing.authorId === reporterId) {
      throw new DomainError('CANNOT_REPORT_SELF', 'You cannot report your own listing', 'listingId');
    }
    await this.transactions.run(async (tx) => {
      const { reportId } = await this.reportCasesRepository.addListingReport(
        listingId,
        { reporterId, reason, comment: comment || null },
        tx,
      );
      await this.notifyReceived(reporterId, reportId, tx);
    });
    await this.audit(reporterId, AuditAction.ReportCreate, 'listing', listingId, 'created');
  }

  /** SAFE-003: tells the reporter the report was received, in the transaction that stores it. */
  private async notifyReceived(reporterId: string, reportId: string, tx: Transaction): Promise<void> {
    await this.notificationsService.notify(reporterId, 'report_received', {}, `report_received:${reportId}`, tx);
  }

  async listCases(status: ReportCaseStatus, page: PageRequest): Promise<Page<ReportCase>> {
    const { items, page: info } = await this.reportCasesRepository.findPage(status, page);
    const { toCase } = await this.caseTargets(items);
    return { items: items.map(toCase), page: info };
  }

  async getCase(id: string): Promise<ReportCaseDetails> {
    const found = await this.requireCase(id);
    const { toCase, account } = await this.caseTargets(
      [found],
      found.reports.map((report) => report.reporterId),
    );
    return {
      ...toCase(found),
      reports: found.reports.map(({ reporterId, ...report }) => ({ ...report, reporter: account(reporterId) })),
    };
  }

  /**
   * Bans the reported user and resolves the case (FR-027): their sessions end, their listings leave the feed, their
   * organization is revoked with its events cancelled, and matching ends their applications and matches (UC-001 E3).
   * A case already resolved as banned bans again, so a ban that failed halfway can be retried.
   */
  async ban(caseId: string, adminId: string): Promise<ReportCaseDetails> {
    const { found, accountId } = await this.requireOthersCase(caseId, adminId, AuditAction.Ban);
    if (found.targetType !== 'account') {
      await this.audit(adminId, AuditAction.Ban, 'report_case', caseId, 'refused: listing case');
      throw new DomainError('CONFLICT', 'A listing case is resolved by removing the listing, not by a ban');
    }
    if ((await this.accountsService.findStanding(accountId))?.role === 'admin') {
      await this.audit(adminId, AuditAction.Ban, 'account', accountId, 'refused: administrator');
      throw new DomainError('CANNOT_BAN_ADMIN', 'An administrator cannot be banned; remove the role first');
    }
    const resolved = await this.reportCasesRepository.resolve(caseId, 'banned', adminId, new Date());
    if (!resolved && (await this.requireCase(caseId)).resolution !== 'banned') {
      await this.refuseResolved(adminId, AuditAction.Ban, caseId);
    }
    await this.applyBan(accountId);
    await this.audit(adminId, AuditAction.Ban, 'account', accountId, 'banned');
    return this.getCase(caseId);
  }

  /**
   * Removes the reported listing and resolves the case (FR-028). A case already resolved as removed removes again, so a
   * removal that failed halfway can be retried.
   */
  async removeListing(caseId: string, adminId: string): Promise<ReportCaseDetails> {
    const { found } = await this.requireOthersCase(caseId, adminId, AuditAction.ListingRemove);
    if (found.listingId === null) {
      await this.audit(adminId, AuditAction.ListingRemove, 'report_case', caseId, 'refused: account case');
      throw new DomainError('CONFLICT', 'An account case has no listing to remove');
    }
    const resolved = await this.reportCasesRepository.resolve(caseId, 'removed', adminId, new Date());
    if (!resolved && (await this.requireCase(caseId)).resolution !== 'removed') {
      await this.refuseResolved(adminId, AuditAction.ListingRemove, caseId);
    }
    await this.listingsService.removeReported(found.listingId);
    await this.audit(adminId, AuditAction.ListingRemove, 'listing', found.listingId, 'removed');
    return this.getCase(caseId);
  }

  /** Closes the case without action, for reports that turn out unfounded. */
  async dismiss(caseId: string, adminId: string): Promise<ReportCaseDetails> {
    await this.requireOthersCase(caseId, adminId, AuditAction.CaseDismiss);
    if (!(await this.reportCasesRepository.resolve(caseId, 'dismissed', adminId, new Date()))) {
      await this.refuseResolved(adminId, AuditAction.CaseDismiss, caseId);
    }
    await this.audit(adminId, AuditAction.CaseDismiss, 'report_case', caseId, 'dismissed');
    return this.getCase(caseId);
  }

  /**
   * Who of a pool must not be matched: pairs where one reported the other, whatever came of the report, and banned
   * users (FR-020, HLD I2).
   */
  async exclusionsFor(userIds: string[], tx?: Transaction): Promise<MatchingExclusions> {
    const ids = [...new Set(userIds)];
    const [reported, banned] = await Promise.all([
      this.reportCasesRepository.findReportedPairs(ids, tx),
      this.accountsService.findBanned(ids, tx),
    ]);
    return { reported, banned };
  }

  async stats(): Promise<{ openReports: number }> {
    return { openReports: await this.reportCasesRepository.countOpen() };
  }

  private async requireCase(id: string) {
    const found = await this.reportCasesRepository.findById(id);
    if (!found) {
      throw new DomainError('NOT_FOUND', 'Report case not found');
    }
    return found;
  }

  /**
   * An administrator cannot resolve a case about themselves or their own listing. Gives the case and the account it is
   * about: the reported user, or the listing's author.
   */
  private async requireOthersCase(caseId: string, adminId: string, action: CaseAction) {
    const found = await this.requireCase(caseId);
    const { accountIdOf } = await this.caseListings([found]);
    const accountId = accountIdOf(found);
    if (accountId === adminId) {
      await this.audit(adminId, action, 'report_case', caseId, 'refused: own case');
      throw new DomainError('CANNOT_RESOLVE_OWN_CASE', 'A case about yourself is resolved by another administrator');
    }
    return { found, accountId };
  }

  /** Every step changes nothing when it is done already, so a retried ban finishes what a failed one left. */
  private async applyBan(accountId: string): Promise<void> {
    // The ban and its job commit together, so matching always learns of it (job-queue.md, rule 1).
    await this.transactions.run(async (tx) => {
      await this.accountsService.ban(accountId, tx);
      await this.jobs.enqueue<UserBannedPayload>(USER_BANNED_JOB, { userId: accountId }, undefined, tx);
    });
    await this.accountsService.endSessions(accountId);
    await this.listingsService.removeAllOf(accountId);
    await this.organizationsService.revoke(accountId);
    await this.eventsService.cancelAllOf(accountId);
  }

  private async refuseResolved(adminId: string, action: CaseAction, caseId: string): Promise<never> {
    await this.audit(adminId, action, 'report_case', caseId, 'refused: already resolved');
    throw new DomainError('CONFLICT', 'The case is already resolved');
  }

  private async audit<Action extends AuditAction>(
    actorId: string,
    action: Action,
    targetType: AuditTarget,
    targetId: string,
    result: AuditResult<Action>,
  ) {
    await this.auditLogRepository.record({ actorId, action, targetType, targetId, result });
  }

  /** The listings of these cases, and who each case is about: the reported user, or the listing's author. */
  private async caseListings(records: ReportCaseRecord[]) {
    const listings = new Map(
      (await this.listingsService.findByIds(records.flatMap((record) => record.listingId ?? []))).map((listing) => [
        listing.id,
        listing,
      ]),
    );
    const listingOf = (record: ReportCaseRecord): Listing | null => {
      if (record.listingId === null) {
        return null;
      }
      const listing = listings.get(record.listingId);
      // A reported listing is never deleted, only marked removed; a missing one is a data bug, so a 500.
      if (!listing) {
        throw new Error(`Report case ${record.id} refers to a missing listing`);
      }
      return listing;
    };
    // A case has exactly one target (report_cases_one_target_check): the account, or the listing.
    const accountIdOf = (record: ReportCaseRecord): string =>
      listingOf(record)?.authorId ?? (record.accountId as string);
    return { listingOf, accountIdOf };
  }

  /** What the administrator sees of these cases' targets; `otherAccountIds` are loaded too, such as the reporters. */
  private async caseTargets(records: ReportCaseRecord[], otherAccountIds: string[] = []) {
    const { listingOf, accountIdOf } = await this.caseListings(records);
    const summaries = await this.profilesService.getSummaries([...records.map(accountIdOf), ...otherAccountIds]);
    const account = (id: string): CaseAccount => {
      const summary = summaries.get(id);
      return { id, username: summary?.username ?? null, displayName: summary?.displayName ?? null };
    };
    const toCase = (record: ReportCaseRecord): ReportCase => {
      const { accountId: _accountId, listingId: _listingId, ...rest } = record;
      const listing = listingOf(record);
      return {
        ...rest,
        account: account(accountIdOf(record)),
        listing: listing && {
          id: listing.id,
          title: listing.title,
          description: listing.description,
          date: listing.date,
          status: listing.status,
        },
      };
    };
    return { toCase, account };
  }
}
