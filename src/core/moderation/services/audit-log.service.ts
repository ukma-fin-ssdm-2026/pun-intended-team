// Written with the help of Claude
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { DAY_MS } from '../../common/durations.ts';
import { JobQueue } from '../../jobs/adapters/job-queue.ts';
import { AUDIT_RECORD_JOB, type AuditRecordPayload } from '../../jobs/types/audit-record.ts';
import { AuditLogRepository } from '../repositories/audit-log.repository.ts';

/** The job that deletes the audit log past retention (HLD I3). */
export const AUDIT_RETENTION_JOB = 'moderation.retention';

/** Daily at 03:30 UTC, after the nightly backup and the import. */
export const AUDIT_RETENTION_CRON = '30 3 * * *';

const RETENTION_DAYS = 90; // SEC-004, OQ-002
// Sign-ins and admin actions come in bursts; one job per poll would write one record every 2 s.
const RECORD_BATCH_SIZE = 20;

/** Writes the records other modules enqueue, and deletes them after 90 days (SEC-004). */
@Injectable()
export class AuditLogService implements OnModuleInit {
  constructor(
    private readonly auditLogRepository: AuditLogRepository,
    private readonly jobs: JobQueue,
  ) {}

  onModuleInit(): void {
    this.jobs.register<AuditRecordPayload>(
      AUDIT_RECORD_JOB,
      ({ id, payload, enqueuedAt }) => this.record(payload, id, enqueuedAt),
      { batchSize: RECORD_BATCH_SIZE },
    );
    this.jobs.register(AUDIT_RETENTION_JOB, () => this.deleteExpired());
    this.jobs.schedule(AUDIT_RETENTION_JOB, AUDIT_RETENTION_CRON);
  }

  /** `at` is when the job was enqueued, right after the action, so records keep the order of the actions. */
  async record({ once, ...entry }: AuditRecordPayload, jobId?: string, at?: Date): Promise<void> {
    if (once && (await this.auditLogRepository.has(entry))) {
      return;
    }
    await this.auditLogRepository.record(entry, jobId, at);
  }

  async deleteExpired(now = new Date()): Promise<void> {
    await this.auditLogRepository.deleteBefore(new Date(now.getTime() - RETENTION_DAYS * DAY_MS));
  }
}
