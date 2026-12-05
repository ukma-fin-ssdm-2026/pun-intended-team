// Written with the help of Claude
import type { Href } from 'expo-router';

import type { components } from '@/api/schema';
import { createStore } from '@/state/store';

export type Notification = components['schemas']['Notification'];

export type NotificationsState =
  | { status: 'idle' | 'loading' | 'error'; notifications?: undefined }
  | { status: 'loaded'; notifications: Notification[] };

const store = createStore<{ state: NotificationsState }>({ state: { status: 'idle' } });

// Counts sign-ins and sign-outs: a load or read of an earlier session is dropped.
let session = 0;

export const notificationsSession = () => session;

export const useNotificationsState = () => store.use().state;
export const notificationsState = () => store.get().state;

export function setNotificationsState(state: NotificationsState, from = session) {
  if (from === session) store.set({ state });
}

/** Puts the notification the API returned in place of the one with its id. */
export function putNotification(notification: Notification, from = session) {
  const current = notificationsState();
  if (from !== session || current.status !== 'loaded') return;
  setNotificationsState({
    status: 'loaded',
    notifications: current.notifications.map((item) => (item.id === notification.id ? notification : item)),
  });
}

export function clearNotifications() {
  session += 1;
  store.set({ state: { status: 'idle' } });
}

export function unreadCount(notifications: Notification[]): number {
  return notifications.filter(({ readAt }) => readAt === null).length;
}

// Without an event in the payload, every matching notification opens the Метчі tab.
const MATCHING: Notification['type'][] = [
  'match_proposed',
  'match_mutual',
  'respond_soon',
  'not_a_match',
  'match_cancelled',
  'continue_matching',
  'removed_from_matching',
  'no_match_found',
];

/**
 * Where a notification leads, from its inbox row or its push. "No match found" and "continue matching?" open the search
 * screen of their event, which says what to do next; "removed from matching" opens the event, to apply again. A listing
 * request opens its sheet on the inbox.
 */
export function notificationHref({ type, payload: { eventId, listingRequestId } }: Notification): Href | undefined {
  if (typeof eventId === 'string') {
    if (type === 'no_match_found' || type === 'continue_matching') {
      return { pathname: '/events/[id]/search', params: { id: eventId } };
    }
    if (type === 'removed_from_matching') return { pathname: '/events/[id]', params: { id: eventId } };
  }
  if (typeof listingRequestId === 'string') {
    if (type === 'listing_request') return { pathname: '/notifications', params: { request: listingRequestId } };
    if (type === 'listing_request_accepted') return { pathname: '/mutual', params: { request: listingRequestId } };
  }
  return MATCHING.includes(type) ? '/matches' : undefined;
}
