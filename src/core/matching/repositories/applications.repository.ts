// Written with the help of Claude
import type { Transaction } from '../../common/transaction.ts';
import type { Application, ApplicationRecord, ApplicationStatus } from '../types/application.ts';

export abstract class ApplicationsRepository {
  /** Throws ALREADY_APPLIED when the user already has an active application for the event. */
  abstract create(application: ApplicationRecord, tx?: Transaction): Promise<Application>;

  /** The applications waiting in the pool of any of the sessions, oldest first. */
  abstract findPool(sessionIds: string[], tx: Transaction): Promise<Application[]>;

  abstract findById(id: string, tx?: Transaction): Promise<Application | undefined>;

  abstract findByUserAndEvent(userId: string, eventId: string, tx?: Transaction): Promise<Application[]>;

  /** The user's applications with one of the statuses, at any event. */
  abstract findByUser(userId: string, statuses: ApplicationStatus[], tx?: Transaction): Promise<Application[]>;

  /** The user's applications with one of the statuses, and those with no match that the user has not dismissed. */
  abstract findListed(userId: string, statuses: ApplicationStatus[]): Promise<Application[]>;

  /** Withdraws the application if its status is still one of `from`; undefined if it changed meanwhile. */
  abstract withdraw(id: string, from: ApplicationStatus[], tx: Transaction): Promise<Application | undefined>;

  /** The applications with one of the statuses that list one of the sessions among their days. */
  abstract findBySessions(
    sessionIds: string[],
    statuses: ApplicationStatus[],
    tx?: Transaction,
  ): Promise<Application[]>;

  /** Cancels the applications whose status is still one of `from`. */
  abstract cancel(ids: string[], from: ApplicationStatus[], tx?: Transaction): Promise<void>;

  /** Takes the sessions out of the days of the applications. */
  abstract removeDays(ids: string[], sessionIds: string[], tx?: Transaction): Promise<void>;

  /** Every application waiting on `fromSessionId` waits on `toSessionId` instead. */
  abstract moveDay(fromSessionId: string, toSessionId: string, tx?: Transaction): Promise<void>;

  /** Moves the applications still in the pool or paused to `no_match` (FR-018). */
  abstract markNoMatch(ids: string[], tx: Transaction): Promise<void>;

  /**
   * Counts an unanswered proposal against each application still `paired`: it is paused, or removed once it has
   * `removeAt` strikes (matching.md, rule 6). Returns the applications it struck, with their new status.
   */
  abstract strike(ids: string[], removeAt: number, tx: Transaction): Promise<Application[]>;

  /** Puts a paused application back in the pool; false if it has another status. */
  abstract resume(id: string): Promise<boolean>;

  /** Hides an application with no match from the user's list; false if it has another status. */
  abstract dismiss(id: string): Promise<boolean>;
}
