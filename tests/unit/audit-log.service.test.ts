// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import type { JobQueue } from '../../dist/core/jobs/adapters/job-queue.js';
import { AUDIT_RECORD_JOB, type AuditEntry } from '../../dist/core/jobs/types/audit-record.js';
import type { AuditLogRepository } from '../../dist/core/moderation/repositories/audit-log.repository.js';
import {
  AUDIT_RETENTION_CRON,
  AUDIT_RETENTION_JOB,
  AuditLogService,
} from '../../dist/core/moderation/services/audit-log.service.js';
import { ACCOUNT_ID } from './fixtures/accounts.ts';
import { NOW } from './fixtures/clock.ts';
import { aJobQueue } from './fixtures/jobs.ts';

const JOB_ID = 'f0000000-0000-4000-8000-000000000001';
const REVEAL: AuditEntry = {
  actorId: ACCOUNT_ID,
  action: 'match.contacts_reveal',
  targetType: 'match',
  targetId: 'match-1',
  result: 'revealed',
};

function makeService({ recorded = false } = {}) {
  const auditLogRepository = {
    record: mock.fn<(entry: AuditEntry, jobId?: string, at?: Date) => Promise<void>>(() => Promise.resolve()),
    has: mock.fn(() => Promise.resolve(recorded)),
    deleteBefore: mock.fn<(cutoff: Date) => Promise<number>>(() => Promise.resolve(0)),
  };
  const jobs = aJobQueue();
  const service = new AuditLogService(auditLogRepository as unknown as AuditLogRepository, jobs as unknown as JobQueue);
  return { service, auditLogRepository, jobs };
}

// SEC-004
describe('AuditLogService', () => {
  test('handles audit.record and runs the retention daily', () => {
    const { service, jobs } = makeService();

    service.onModuleInit();

    assert.deepEqual(
      jobs.register.mock.calls.map(({ arguments: [name] }) => name),
      [AUDIT_RECORD_JOB, AUDIT_RETENTION_JOB],
    );
    assert.deepEqual(jobs.register.mock.calls[0]?.arguments[2], { batchSize: 20 });
    assert.deepEqual(jobs.schedule.mock.calls[0]?.arguments, [AUDIT_RETENTION_JOB, AUDIT_RETENTION_CRON]);
  });

  test('records each job under its id and at the time it was enqueued, so a retried job writes its record once', async () => {
    const { service, jobs, auditLogRepository } = makeService();
    service.onModuleInit();
    const handler = jobs.register.mock.calls[0]?.arguments[1];

    await handler?.({ id: JOB_ID, name: AUDIT_RECORD_JOB, payload: REVEAL, enqueuedAt: NOW });

    assert.deepEqual(auditLogRepository.record.mock.calls[0]?.arguments, [REVEAL, JOB_ID, NOW]);
  });

  test('records the entry it is given', async () => {
    const { service, auditLogRepository } = makeService();
    const signIn: AuditEntry = {
      action: 'account.sign_in',
      result: 'failed: unknown account',
      ipAddress: '203.0.113.7',
    };

    await service.record(signIn, JOB_ID);

    assert.deepEqual(auditLogRepository.record.mock.calls[0]?.arguments, [signIn, JOB_ID, undefined]);
    assert.equal(auditLogRepository.has.mock.callCount(), 0);
  });

  test('records an entry marked once only the first time', async () => {
    const first = makeService({ recorded: false });
    const again = makeService({ recorded: true });

    await first.service.record({ ...REVEAL, once: true });
    await again.service.record({ ...REVEAL, once: true });

    assert.deepEqual(first.auditLogRepository.has.mock.calls[0]?.arguments, [REVEAL]);
    assert.deepEqual(first.auditLogRepository.record.mock.calls[0]?.arguments, [REVEAL, undefined, undefined]);
    assert.equal(again.auditLogRepository.record.mock.callCount(), 0);
  });

  // OQ-002
  test('deletes the records older than 90 days', async () => {
    const { service, auditLogRepository } = makeService();

    await service.deleteExpired(NOW);

    assert.deepEqual(auditLogRepository.deleteBefore.mock.calls[0]?.arguments, [
      new Date(NOW.getTime() - 90 * 24 * 60 * 60 * 1000),
    ]);
  });
});
