// Written with the help of Claude
import type { EventSession } from '../../catalog/types/event-session.ts';
import { DAY_MS, HOUR_MS } from '../../common/durations.ts';

/** How long before a session starts each round pairs its pool (matching.md, policy). */
const ROUND_OFFSETS_MS = [7 * DAY_MS, 3 * DAY_MS, DAY_MS, 6 * HOUR_MS];

/** How long before a session starts its applicants are reminded of it (FR-024). */
const REMINDER_OFFSET_MS = 3 * HOUR_MS;

/** The longest a proposal waits for both answers (matching.md, rule 4). */
const PROPOSAL_LIFETIME_MS = DAY_MS;

/** How long before a proposal ends its users are asked to respond (notifications.md, catalogue). */
const RESPOND_SOON_BEFORE_MS = 4 * HOUR_MS;

/** The rounds of a session still to come after `now`, soonest first; past offsets are skipped (rule 2). */
export function roundTimes(sessionStartsAt: Date | string, now: Date = new Date()): Date[] {
  const start = new Date(sessionStartsAt).getTime();
  return ROUND_OFFSETS_MS.map((offset) => new Date(start - offset)).filter((round) => round > now);
}

/** When the applicants of a session are reminded of it: 3 hours before it starts. */
export function reminderTime(sessionStartsAt: Date | string): Date {
  return new Date(new Date(sessionStartsAt).getTime() - REMINDER_OFFSET_MS);
}

/** The first round after `now`; undefined once the last round has run. */
export function nextRoundAt(sessionStartsAt: Date | string, now: Date = new Date()): Date | undefined {
  return roundTimes(sessionStartsAt, now)[0];
}

/**
 * When a proposal made at `createdAt` ends unanswered: 24 hours later, or when the next round on any of the shared
 * days starts, or at the last shared day's cutoff, whichever comes first (matching.md, rule 4).
 */
export function proposalValidUntil(createdAt: Date, sharedDays: Pick<EventSession, 'startsAt' | 'cutoffAt'>[]): Date {
  const cutoffs = sharedDays.map(({ cutoffAt }) => new Date(cutoffAt).getTime());
  const limits = [
    createdAt.getTime() + PROPOSAL_LIFETIME_MS,
    ...sharedDays.flatMap(({ startsAt }) => nextRoundAt(startsAt, createdAt)?.getTime() ?? []),
    ...(cutoffs.length > 0 ? [Math.max(...cutoffs)] : []),
  ];
  return new Date(Math.min(...limits));
}

/**
 * When the users who have not answered a proposal made at `createdAt` are asked to respond: 4 hours before
 * `validUntil`, or halfway when the proposal lasts less than 8 hours (notifications.md, catalogue).
 */
export function respondSoonAt(createdAt: Date, validUntil: Date): Date {
  const lifetime = validUntil.getTime() - createdAt.getTime();
  return new Date(validUntil.getTime() - Math.min(RESPOND_SOON_BEFORE_MS, lifetime / 2));
}
