// Written with the help of Claude
/** A job as its handler receives it. */
export interface Job<Payload extends object = object> {
  id: string;
  name: string;
  payload: Payload;
  /** When the job was enqueued; a retry keeps it. */
  enqueuedAt: Date;
}

/**
 * Throws to fail the job, which is then retried. Delivery is at-least-once, so a handler checks the current state
 * first and does nothing for a job whose work is already done or no longer wanted.
 */
export type JobHandler<Payload extends object = object> = (job: Job<Payload>) => Promise<void>;

/** When a job may start: at once (no options), after a delay, or at a given time. */
export type EnqueueOptions = { delayMs: number; runAt?: never } | { runAt: Date; delayMs?: never };

/** How the jobs of one name are run; what is left out keeps the default (3 retries, 15 minutes to finish). */
export interface QueueOptions {
  /** How often a failed job is tried again; 0 for never. */
  retryLimit?: number;
  /** How long a job may run before it counts as failed. */
  timeoutSeconds?: number;
  /**
   * How many jobs a worker takes at once; while it gets full batches it takes the next at once, without waiting for
   * the polling interval. A failed job fails the jobs taken with it, which are then retried too.
   */
  batchSize?: number;
}
