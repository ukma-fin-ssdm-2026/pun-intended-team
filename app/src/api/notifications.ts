// Written with the help of Claude
import { applicationsState } from '@/state/applications';
import { matchesState } from '@/state/matches';
import {
  notificationsSession,
  notificationsState,
  putNotification,
  setNotificationsState,
  type Notification,
} from '@/state/notifications';

import { loadMyApplications } from './applications';
import { apiClient } from './client';
import { loadMyMatches } from './matches';
import { call } from './public-client';

let request: { session: number; done: Promise<void> } | undefined;

// The first page, newest first: one request at a time per session, however many screens ask. A loaded inbox stays
// while it is read again.
export function loadNotifications() {
  const from = notificationsSession();
  if (request?.session === from) return request.done;
  const done = (async () => {
    const before = notificationsState().notifications;
    if (!before) setNotificationsState({ status: 'loading' }, from);
    const result = await call(() => apiClient.GET('/api/v1/me/notifications'));
    setNotificationsState(
      result.ok ? { status: 'loaded', notifications: result.data.items } : { status: 'error' },
      from,
    );
    // Without an earlier read every notification is new, e.g. on the web app reloaded on the search screen.
    if (result.ok && from === notificationsSession()) {
      const seen = new Set(before?.map(({ id }) => id));
      if (result.data.items.some(({ id }) => !seen.has(id))) refreshMatching();
    }
  })().finally(() => {
    if (request?.done === done) request = undefined;
  });
  request = { session: from, done };
  return done;
}

// A new notification may be a proposal, an answer or an event change: the lists already loaded are read again.
function refreshMatching() {
  if (applicationsState().status === 'loaded') void loadMyApplications();
  if (matchesState().status === 'loaded') void loadMyMatches();
}

const findLoaded = (id: string): Notification | undefined =>
  notificationsState().notifications?.find((n) => n.id === id);

// Marks the notification read and returns it, so a tapped push gets the notification it was sent for.
export async function readNotification(id: string) {
  const from = notificationsSession();
  const result = await call(() => apiClient.POST('/api/v1/notifications/{id}/read', { params: { path: { id } } }));
  if (result.ok) putNotification(result.data, from);
  return result;
}

// Unread until the API says otherwise, so a read that did not reach it is sent again on the next tap.
export async function markNotificationRead(id: string) {
  if (findLoaded(id)?.readAt) return;
  await readNotification(id);
}

// The API has no read-all, so each unread notification is read on its own.
export async function markAllNotificationsRead() {
  const unread = notificationsState().notifications?.filter(({ readAt }) => readAt === null) ?? [];
  await Promise.all(unread.map(({ id }) => markNotificationRead(id)));
}
