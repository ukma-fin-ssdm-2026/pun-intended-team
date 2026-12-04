// Written with the help of Claude
import type { EventSession } from '../../catalog/types/event-session.ts';

/** The days both applications list (matching.md, rule 9). */
export function sharedDays(daysOfA: string[], daysOfB: string[]): string[] {
  const ofB = new Set(daysOfB);
  return daysOfA.filter((id) => ofB.has(id));
}

/** A day still in play: scheduled, and not started yet or still taking applications (matching.md, rule 10). */
export function isDayAhead(session: EventSession | undefined, now: Date): boolean {
  return session?.status === 'scheduled' && (new Date(session.startsAt) > now || new Date(session.cutoffAt) > now);
}
