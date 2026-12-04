// Written with the help of Claude
import type { NewNotification, NotificationType } from '../../notifications/types/notification.ts';
import type { Application } from '../types/application.ts';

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

/** One notification of `type` about each application to its user; its dedupe key names the application. */
export function applicationNotifications(
  type: NotificationType,
  applications: Pick<Application, 'id' | 'userId' | 'eventId'>[],
): NewNotification[] {
  return applications.map(({ id, userId, eventId }) => ({
    accountId: userId,
    type,
    payload: { applicationId: id, eventId },
    dedupeKey: `${type}:${id}`,
  }));
}
