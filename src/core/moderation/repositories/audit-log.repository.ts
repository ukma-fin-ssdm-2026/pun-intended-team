// Written with the help of Claude
import type { AuditEntry } from '../../jobs/types/audit-record.ts';

/** The audit log (SEC-004). */
export abstract class AuditLogRepository {
  abstract record(entry: AuditEntry): Promise<void>;

  /** Whether the log has a record of this actor, action and target. */
  abstract has(entry: Pick<AuditEntry, 'actorId' | 'action' | 'targetType' | 'targetId'>): Promise<boolean>;

  /** Deletes the records made before `cutoff`; gives how many. */
  abstract deleteBefore(cutoff: Date): Promise<number>;
}
