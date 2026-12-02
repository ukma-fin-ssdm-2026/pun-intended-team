// Written with the help of Claude
import { Logger } from '@nestjs/common';
import type { JobQueue } from '../adapters/job-queue.ts';
import { AUDIT_RECORD_JOB, type AuditAction, type AuditRecordPayload } from '../types/audit-record.ts';

const logger = new Logger('AuditTrail');

/**
 * Has moderation record an action once it succeeded. Enqueued without a transaction, the exception to job-queue.md,
 * rule 1: sign-ins and password changes run several transactions of their own. A record that cannot be enqueued, as
 * when the database is down, is logged and lost: the action keeps its own answer.
 */
export async function recordAudit<Action extends AuditAction>(
  jobs: JobQueue,
  entry: AuditRecordPayload<Action>,
): Promise<void> {
  try {
    await jobs.enqueue(AUDIT_RECORD_JOB, entry);
  } catch (error) {
    logger.error(
      `An audit record of ${entry.action} (${entry.result}) could not be enqueued`,
      error instanceof Error ? error.stack : error,
    );
  }
}
