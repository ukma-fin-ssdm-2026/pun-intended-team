// Written with the help of Claude
/** The notifications of the catalogue (notifications.md). */
export const notificationTypes = [
  'match_proposed',
  'match_mutual',
  'respond_soon',
  'not_a_match',
  'match_cancelled',
  'continue_matching',
  'removed_from_matching',
  'no_match_found',
  'event_reminder',
  'event_changed',
  'report_received',
  'listing_request',
  'listing_request_accepted',
] as const;

export type NotificationType = (typeof notificationTypes)[number];

/** The types the catalogue puts only in the inbox, with no push. */
export const inboxOnlyTypes: readonly NotificationType[] = ['removed_from_matching'];

/** Where the push of a notification stands; `skipped` when there was nothing to push it to, or its type has no push. */
export type PushStatus = 'pending' | 'sent' | 'failed' | 'skipped';

/** What the notification is about, beyond its type, as plain JSON. Never contact details (data model). */
export type NotificationPayload = Record<string, unknown>;

/** One row of a user's inbox. */
export interface Notification {
  id: string;
  accountId: string;
  type: NotificationType;
  payload: NotificationPayload;
  pushStatus: PushStatus;
  readAt: string | null;
  createdAt: string;
}

/** What a notification says, in its push and its inbox row (notification-texts.ts). */
export interface NotificationText {
  title: string;
  text: string;
}

/** A notification as its recipient reads it, with its words, which are not stored. */
export type InboxNotification = Notification & NotificationText;

/** A notification to store; one per `dedupeKey`, so a sender that runs twice notifies once. */
export interface NewNotification {
  accountId: string;
  type: NotificationType;
  payload: NotificationPayload;
  dedupeKey: string;
}
