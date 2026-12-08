// Written with the help of Claude
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { DAY_MS } from '../../common/durations.ts';
import { JobQueue } from '../../jobs/adapters/job-queue.ts';
import { SessionsRepository } from '../repositories/sessions.repository.ts';
import { VerificationCodesRepository } from '../repositories/verification-codes.repository.ts';

/** The job that deletes ended sessions and old codes (HLD I3). */
export const IDENTITY_RETENTION_JOB = 'identity.retention';

/** Daily at 03:45 UTC, after the nightly backup, the import and `moderation.retention`. */
export const IDENTITY_RETENTION_CRON = '45 3 * * *';

/** Deletes the sessions that expired or were revoked (SEC-005) and the codes no limit counts any more (SEC-008). */
@Injectable()
export class IdentityRetentionService implements OnModuleInit {
  private readonly logger = new Logger(IdentityRetentionService.name);

  constructor(
    private readonly sessionsRepository: SessionsRepository,
    private readonly verificationCodesRepository: VerificationCodesRepository,
    private readonly jobs: JobQueue,
  ) {}

  onModuleInit(): void {
    this.jobs.register(IDENTITY_RETENTION_JOB, () => this.deleteExpired());
    this.jobs.schedule(IDENTITY_RETENTION_JOB, IDENTITY_RETENTION_CRON);
  }

  async deleteExpired(now = new Date()): Promise<void> {
    const sessions = await this.sessionsRepository.deleteEnded(now);
    // A code expires after 10 minutes but counts towards the limit of 5 a day for 24 hours after it was sent.
    const codes = await this.verificationCodesRepository.deleteSentBefore(new Date(now.getTime() - DAY_MS));
    this.logger.log(`Deleted ${sessions} ended sessions and ${codes} codes sent over a day ago`);
  }
}
