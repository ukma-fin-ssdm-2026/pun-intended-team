// Written with the help of Claude
import type { NewNotification, NotificationType } from '../../notifications/types/notification.ts';

/** One notification of `type` about the match to each of the users; its dedupe key names the match and the user. */
export function matchNotifications(
  type: NotificationType,
  match: { id: string; eventId: string },
  userIds: string[],
): NewNotification[] {
  return userIds.map((userId) => ({
    accountId: userId,
    type,
    payload: { matchId: match.id, eventId: match.eventId },
    dedupeKey: `${type}:${match.id}:${userId}`,
  }));
}
