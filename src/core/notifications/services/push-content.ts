// Written with the help of Claude
import type { Notification, NotificationPayload, NotificationType } from '../types/notification.ts';
import type { PushMessage } from '../types/push.ts';

type PushText = Pick<PushMessage, 'title' | 'body'>;

// In Ukrainian, as the app speaks. Types whose senders are not built yet get the general line.
const texts: Partial<Record<NotificationType, (notification: Notification) => PushText>> = {
  match_proposed: () => ({ title: 'Новий метч', body: 'Знайшли тобі компанію на подію.' }),
  match_mutual: () => ({ title: 'Це взаємно!', body: 'Ви обоє прийняли метч! Бігом вирішувати, де здибетесь' }),
  respond_soon: () => ({ title: 'Час відповісти', body: 'Пропозиція скоро завершиться. Встигни відповісти.' }),
  not_a_match: () => ({
    title: 'Не цього разу',
    body: 'В житті буває – не всі пропозиції успішні. Але ми знайдемо тобі когось нового!',
  }),
  match_cancelled: () => ({
    title: 'Метч скасовано',
    body: 'Компанія на цю подію більше недоступна. Але ми знайдемо тобі когось нового!',
  }),
  continue_matching: () => ({ title: 'Шукати далі?', body: 'Пропозиція лишилася без відповіді. Продовжити пошук?' }),
  no_match_found: () => ({ body: 'Цього разу компанії не знайшлося. Але завжди можна обрати іншу подію!' }),
  event_changed: ({ payload }) => eventChangedText(payload),
  report_received: () => ({ body: 'Ми отримали вашу скаргу й розглянемо її.' }),
  // The display name, as the API knows no grammatical gender to agree a verb with.
  listing_request: ({ payload }) => ({ title: 'Новий запит', body: `${nameOf(payload)} хоче піти з тобою` }),
  listing_request_accepted: ({ payload }) => ({ title: 'Запит прийнято', body: `${nameOf(payload)}: запит прийнято` }),
};

const GENERAL_BODY = 'У вас нове сповіщення в Nearby.';

/** The push of a notification, for every device of the account; the app opens the notification from `data`. */
export function pushContent(notification: Notification): Omit<PushMessage, 'to'> {
  const text = texts[notification.type]?.(notification) ?? { body: GENERAL_BODY };
  return { ...text, data: { notificationId: notification.id, type: notification.type } };
}

function nameOf(payload: NotificationPayload): string {
  return typeof payload.displayName === 'string' ? payload.displayName : 'Хтось';
}

/**
 * With "ти", as the app's inbox. By what the change did to the application (matching.md, rule 10): the event was
 * cancelled, the application was cancelled since no day of it is left, every changed day moved to another time, or a
 * day is gone; and whether a mutual match was cancelled or kept.
 */
function eventChangedText(payload: NotificationPayload): PushText {
  const match = payload.match as { cancelled: boolean } | undefined;
  if (payload.change === 'cancelled') {
    return {
      title: 'Подію скасовано',
      body: match?.cancelled
        ? 'Подію з твоєї заявки скасовано, тож ваша зустріч не відбудеться.'
        : 'Подію з твоєї заявки скасовано.',
    };
  }
  if (match?.cancelled) {
    return {
      title: 'Метч скасовано',
      body: 'Цього дня подія не відбудеться, тож ваша зустріч скасована.',
    };
  }
  if (payload.applicationCancelled === true) {
    return {
      title: 'Заявку скасовано',
      body: 'Розклад події змінився, і в твоїй заявці не лишилося жодного дня. Можеш подати нову.',
    };
  }
  const sessions = (payload.sessions ?? []) as { to: string | null }[];
  if (sessions.every(({ to }) => to !== null)) {
    return {
      title: 'Час події змінився',
      body: match ? 'Перевір новий час події. Ваш метч у силі.' : 'Перевір новий час події.',
    };
  }
  return { title: 'Розклад події змінився', body: 'Один із днів твоєї заявки скасовано. Перевір заявку.' };
}
