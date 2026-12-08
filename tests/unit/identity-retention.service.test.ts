// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import type { SessionsRepository } from '../../dist/core/identity/repositories/sessions.repository.js';
import type { VerificationCodesRepository } from '../../dist/core/identity/repositories/verification-codes.repository.js';
import {
  IDENTITY_RETENTION_CRON,
  IDENTITY_RETENTION_JOB,
  IdentityRetentionService,
} from '../../dist/core/identity/services/identity-retention.service.js';
import type { JobQueue } from '../../dist/core/jobs/adapters/job-queue.js';
import { NOW } from './fixtures/clock.ts';
import { aJobQueue } from './fixtures/jobs.ts';

function makeService() {
  const sessionsRepository = { deleteEnded: mock.fn<(now: Date) => Promise<number>>(() => Promise.resolve(0)) };
  const verificationCodesRepository = {
    deleteSentBefore: mock.fn<(cutoff: Date) => Promise<number>>(() => Promise.resolve(0)),
  };
  const jobs = aJobQueue();
  const service = new IdentityRetentionService(
    sessionsRepository as unknown as SessionsRepository,
    verificationCodesRepository as unknown as VerificationCodesRepository,
    jobs as unknown as JobQueue,
  );
  return { service, sessionsRepository, verificationCodesRepository, jobs };
}

// SEC-005, SEC-008
describe('IdentityRetentionService', () => {
  test('runs the retention daily', () => {
    const { service, jobs } = makeService();

    service.onModuleInit();

    assert.deepEqual(jobs.register.mock.calls[0]?.arguments[0], IDENTITY_RETENTION_JOB);
    assert.deepEqual(jobs.schedule.mock.calls[0]?.arguments, [IDENTITY_RETENTION_JOB, IDENTITY_RETENTION_CRON]);
  });

  test('deletes the sessions that ended before now', async () => {
    const { service, sessionsRepository } = makeService();

    await service.deleteExpired(NOW);

    assert.deepEqual(sessionsRepository.deleteEnded.mock.calls[0]?.arguments, [NOW]);
  });

  test('keeps the codes of the last 24 hours, which the daily limit still counts', async () => {
    const { service, verificationCodesRepository } = makeService();

    await service.deleteExpired(NOW);

    assert.deepEqual(verificationCodesRepository.deleteSentBefore.mock.calls[0]?.arguments, [
      new Date(NOW.getTime() - 24 * 60 * 60 * 1000),
    ]);
  });

  test('is the handler of the job', async () => {
    const { service, jobs, sessionsRepository, verificationCodesRepository } = makeService();
    service.onModuleInit();
    const handler = jobs.register.mock.calls[0]?.arguments[1];

    await handler?.({ id: 'job-1', name: IDENTITY_RETENTION_JOB, payload: {}, enqueuedAt: NOW });

    assert.equal(sessionsRepository.deleteEnded.mock.callCount(), 1);
    assert.equal(verificationCodesRepository.deleteSentBefore.mock.callCount(), 1);
  });
});
