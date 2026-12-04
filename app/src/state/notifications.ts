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

type Text = { title: string; text: string };

// One line per type, as the push says it (push-content.ts on the server says the general line for types not sent yet).
// event_changed says what changed, from its payload, below.
const texts: Record<Exclude<Notification['type'], ListingRequestType>, Text> = {
  match_proposed: { title: 'Новий метч', text: 'Знайшли тобі компанію на подію.' },
  match_mutual: { title: 'Це взаємно!', text: 'Ви обоє прийняли метч! Бігом вирішувати, де здибетесь' },
  respond_soon: { title: 'Час відповісти', text: 'Пропозиція скоро завершиться. Встигни відповісти.' },
  not_a_match: {
    title: 'Не цього разу',
    text: 'В житті буває – не всі пропозиції успішні. Але ми знайдемо тобі когось нового!',
  },
  match_cancelled: {
    title: 'Метч скасовано',
    text: 'Компанія на цю подію більше недоступна. Але ми знайдемо тобі когось нового!',
  },
  continue_matching: { title: 'Шукати далі?', text: 'Пропозиція лишилася без відповіді. Продовжити пошук?' },
  removed_from_matching: {
    title: 'Пошук зупинено',
    text: 'Ви залишили дві пропозиції без відповіді - так не робиться!( Пошук метчу можна розпочати ще раз',
  },
  no_match_found: { title: 'Метч не знайшовся', text: 'Цього разу компанії не знайшлося.' },
  event_reminder: { title: 'Нагадування', text: 'Скоро подія, на яку ти йдеш.' },
  event_changed: { title: 'Подію змінено', text: 'Перевір нові деталі події.' },
  report_received: { title: 'Скаргу отримано', text: 'Дякуємо. Модератор розгляне її найближчим часом.' },
};

type ListingRequestType = 'listing_request' | 'listing_request_accepted';

// Т5.1 names who asks, by the display name the payload carries; the API knows no grammatical gender for the verb.
function listingRequestText(type: ListingRequestType, name: string): Text {
  return type === 'listing_request'
    ? { title: `${name} хоче піти з тобою`, text: 'Переглянь запит на своє оголошення.' }
    : { title: `${name}: запит прийнято`, text: 'Контакти відкрито. Домовтеся про зустріч.' };
}

export function notificationText({ type, payload }: Notification): Text {
  if (type === 'listing_request' || type === 'listing_request_accepted') {
    return listingRequestText(type, typeof payload.displayName === 'string' ? payload.displayName : 'Хтось');
  }
  return type === 'event_changed' ? eventChangedText(payload) : texts[type];
}

/**
 * The same cases and lines as the push (push-content.ts on the server): the event was cancelled, a mutual match was
 * cancelled, the application was cancelled, every changed day moved, or a day is gone. No `change`: the general line.
 */
function eventChangedText(payload: Notification['payload']): Text {
  const match = payload.match as { cancelled: boolean } | undefined;
  if (payload.change === 'cancelled') {
    return {
      title: 'Подію скасовано',
      text: match?.cancelled
        ? 'Подію з твоєї заявки скасовано, тож ваша зустріч не відбудеться.'
        : 'Подію з твоєї заявки скасовано.',
    };
  }
  if (payload.change !== 'rescheduled') return texts.event_changed;
  if (match?.cancelled) {
    return { title: 'Метч скасовано', text: 'Цього дня подія не відбудеться, тож ваша зустріч скасована.' };
  }
  if (payload.applicationCancelled === true) {
    return {
      title: 'Заявку скасовано',
      text: 'Розклад події змінився, і в твоїй заявці не лишилося жодного дня. Можеш подати нову.',
    };
  }
  const sessions = (payload.sessions ?? []) as { to: string | null }[];
  if (sessions.every(({ to }) => to !== null)) {
    return {
      title: 'Час події змінився',
      text: match ? 'Перевір новий час події. Ваш метч у силі.' : 'Перевір новий час події.',
    };
  }
  return { title: 'Розклад події змінився', text: 'Один із днів твоєї заявки скасовано. Перевір заявку.' };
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
