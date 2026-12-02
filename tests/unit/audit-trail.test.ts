// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { Logger } from '@nestjs/common';
import type { JobQueue } from '../../dist/core/jobs/adapters/job-queue.js';
import { recordAudit } from '../../dist/core/jobs/services/audit-trail.js';
import { AUDIT_RECORD_JOB, AuditAction } from '../../dist/core/jobs/types/audit-record.js';
import { aJobQueue, enqueued } from './fixtures/jobs.ts';

// SEC-004
describe('recordAudit', () => {
  const entry = { action: AuditAction.GoogleSignIn, result: 'failed: invalid Google token' as const };

  test('enqueues the record for moderation, outside any transaction', async () => {
    const jobs = aJobQueue();

    await recordAudit(jobs as unknown as JobQueue, entry);

    assert.deepEqual(enqueued(jobs), [[AUDIT_RECORD_JOB, entry, undefined]]);
  });

  // REL-09: with the database down, a bad token still gets its own error, not a 500.
  test('logs a record it cannot enqueue and leaves the action its own answer', async (t) => {
    const jobs = aJobQueue();
    jobs.enqueue.mock.mockImplementation(() => Promise.reject(new Error('The job queue is not running')));
    const logged = t.mock.method(Logger.prototype, 'error', () => undefined);

    await recordAudit(jobs as unknown as JobQueue, entry);

    assert.equal(logged.mock.callCount(), 1);
    assert.match(
      String(logged.mock.calls[0]?.arguments[0]),
      /account\.google_sign_in \(failed: invalid Google token\)/,
    );
  });
});
