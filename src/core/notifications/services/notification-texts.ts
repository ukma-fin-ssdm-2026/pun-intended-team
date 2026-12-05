// Written with the help of Claude
import type { NotificationPayload, NotificationText, NotificationType } from '../types/notification.ts';

/**
 * What every notification says, in Ukrainian with "ти", as the app speaks: the title and text of its push and of its
 * inbox row. The only place a notification's words are written.
 */
const texts: { [Type in NotificationType]: (payload: NotificationPayload) => NotificationText } = {
  match_proposed: () => ({ title: 'Новий метч', text: 'Знайшли тобі компанію на подію.' }),
  match_mutual: () => ({ title: 'Це взаємно!', text: 'Ви обоє прийняли метч! Бігом вирішувати, де здибетесь' }),
  respond_soon: () => ({ title: 'Час відповісти', text: 'Пропозиція скоро завершиться. Встигни відповісти.' }),
  not_a_match: () => ({
    title: 'Не цього разу',
    text: 'В житті буває – не всі пропозиції успішні. Але ми знайдемо тобі когось нового!',
  }),
  match_cancelled: () => ({
    title: 'Метч скасовано',
    text: 'Компанія на цю подію більше недоступна. Але ми знайдемо тобі когось нового!',
  }),
  continue_matching: () => ({ title: 'Шукати далі?', text: 'Пропозиція лишилася без відповіді. Продовжити пошук?' }),
  removed_from_matching: () => ({
    title: 'Пошук зупинено',
    text: 'Ви залишили дві пропозиції без відповіді – так не робиться!( Пошук метчу можна розпочати ще раз',
  }),
  no_match_found: () => ({
    title: 'Метч не знайшовся',
    text: 'Цього разу компанії не знайшлося. Але завжди можна обрати іншу подію!',
  }),
  event_reminder: () => ({ title: 'Вже скоро!', text: 'Подія почнеться за 3 години. Час збиратися!' }),
  event_changed: (payload) => eventChangedText(payload),
  report_received: () => ({ title: 'Скаргу отримано', text: 'Дякуємо. Модератор розгляне її найближчим часом.' }),
  // By the display name, as the API knows no grammatical gender to agree a verb with.
  listing_request: (payload) => ({
    title: `${nameOf(payload)} хоче піти з тобою`,
    text: 'Переглянь запит на своє оголошення.',
  }),
  listing_request_accepted: (payload) => ({
    title: `${nameOf(payload)} теж хоче піти з тобою!`,
    text: 'Тепер можна планувати вашу зустріч!',
  }),
};

/** The title and text of a notification, by its type and payload. */
export function notificationText({
  type,
  payload,
}: {
  type: NotificationType;
  payload: NotificationPayload;
}): NotificationText {
  return texts[type](payload);
}

function nameOf(payload: NotificationPayload): string {
  return typeof payload.displayName === 'string' ? payload.displayName : 'Хтось';
}

/**
 * By what the change did to the application (matching.md, rule 10): the event was cancelled, the application was
 * cancelled since no day of it is left, every changed day moved to another time, or a day is gone; and whether a
 * mutual match was cancelled or kept. A row from before the payload said what changed gets the general line.
 */
function eventChangedText(payload: NotificationPayload): NotificationText {
  const match = payload.match as { cancelled: boolean } | undefined;
  if (payload.change === 'cancelled') {
    return {
      title: 'Подію скасовано',
      text: match?.cancelled
        ? 'Подія не відбудеться, а з нею і ваша зустріч. Обирай нову – а ми знайдемо компанію!'
        : 'На жаль, цієї події не буде. Але в каталозі ще багато цікавого!',
    };
  }
  if (payload.change !== 'rescheduled') {
    return { title: 'Подію змінено', text: 'Деталі події оновилися – глянь, що нового!' };
  }
  if (match?.cancelled) {
    return {
      title: 'Метч скасовано',
      text: 'У день вашої зустрічі подія не відбудеться. Можна обрати інший день або іншу подію.',
    };
  }
  if (payload.applicationCancelled === true) {
    return {
      title: 'Заявку скасовано',
      text: 'Розклад змінився, і жоден із твоїх днів більше не підходить. Подай нову заявку!',
    };
  }
  const sessions = (payload.sessions ?? []) as { to: string | null }[];
  if (sessions.every(({ to }) => to !== null)) {
    return {
      title: 'Час події змінився',
      text: match ? 'Подія почнеться в інший час, але ваш метч у силі!' : 'Новий час – на сторінці події.',
    };
  }
  return { title: 'Розклад події змінився', text: 'Один із твоїх обраних днів скасовано, решта – без змін.' };
}
