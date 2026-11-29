// Written with the help of Claude
import type { JobQueue } from '../adapters/job-queue.ts';
import { AUDIT_RECORD_JOB, type AuditAction, type AuditRecordPayload } from '../types/audit-record.ts';

/**
 * Has moderation record an action once it succeeded. Enqueued without a transaction, the exception to job-queue.md,
 * rule 1: sign-ins and password changes run several transactions of their own.
 */
export async function recordAudit<Action extends AuditAction>(
  jobs: JobQueue,
  entry: AuditRecordPayload<Action>,
): Promise<void> {
  await jobs.enqueue(AUDIT_RECORD_JOB, entry);
}
