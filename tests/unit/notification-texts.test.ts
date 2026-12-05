// Written with the help of Claude
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { notificationText } from '../../dist/core/notifications/services/notification-texts.js';
import { notificationTypes, type NotificationType } from '../../dist/core/notifications/types/notification.js';
import { eventChangedTexts } from './fixtures/event-changed-texts.ts';

const texts: [NotificationType, { title: string; text: string }][] = [
  ['match_proposed', { title: 'Новий метч', text: 'Знайшли тобі компанію на подію.' }],
  ['match_mutual', { title: 'Це взаємно!', text: 'Ви обоє прийняли метч! Бігом вирішувати, де здибетесь' }],
  ['respond_soon', { title: 'Час відповісти', text: 'Пропозиція скоро завершиться. Встигни відповісти.' }],
  [
    'not_a_match',
    { title: 'Не цього разу', text: 'В житті буває – не всі пропозиції успішні. Але ми знайдемо тобі когось нового!' },
  ],
  [
    'match_cancelled',
    { title: 'Метч скасовано', text: 'Компанія на цю подію більше недоступна. Але ми знайдемо тобі когось нового!' },
  ],
  ['continue_matching', { title: 'Шукати далі?', text: 'Пропозиція лишилася без відповіді. Продовжити пошук?' }],
  [
    'removed_from_matching',
    {
      title: 'Пошук зупинено',
      text: 'Ви залишили дві пропозиції без відповіді – так не робиться!( Пошук метчу можна розпочати ще раз',
    },
  ],
  [
    'no_match_found',
    { title: 'Метч не знайшовся', text: 'Цього разу компанії не знайшлося. Але завжди можна обрати іншу подію!' },
  ],
  ['event_reminder', { title: 'Вже скоро!', text: 'Подія почнеться за 3 години. Час збиратися!' }],
  ['report_received', { title: 'Скаргу отримано', text: 'Дякуємо. Модератор розгляне її найближчим часом.' }],
];

describe('notificationText', () => {
  for (const [type, expected] of texts) {
    test(`says ${type} in the app's words`, () => {
      assert.deepEqual(notificationText({ type, payload: { matchId: 'm', eventId: 'e' } }), expected);
    });
  }

  for (const { name, payload, title, text } of eventChangedTexts) {
    test(`says for event_changed that ${name}`, () => {
      assert.deepEqual(notificationText({ type: 'event_changed', payload }), { title, text });
    });
  }

  test('says the general line for an event_changed row from before the payload said what changed', () => {
    assert.deepEqual(notificationText({ type: 'event_changed', payload: { eventId: 'e', applicationId: 'a' } }), {
      title: 'Подію змінено',
      text: 'Деталі події оновилися – глянь, що нового!',
    });
  });

  const listingRequestTexts = [
    ['listing_request', { title: 'Ірина хоче піти з тобою', text: 'Переглянь запит на своє оголошення.' }],
    [
      'listing_request_accepted',
      { title: 'Ірина теж хоче піти з тобою!', text: 'Тепер можна планувати вашу зустріч!' },
    ],
  ] as const;
  for (const [type, expected] of listingRequestTexts) {
    test(`names the other side in ${type}, with no gendered verb`, () => {
      const payload = { listingRequestId: 'r', listingId: 'l', displayName: 'Ірина' };

      assert.deepEqual(notificationText({ type, payload }), expected);
    });
  }

  test('says "Хтось" for a listing request whose payload has no name', () => {
    assert.match(notificationText({ type: 'listing_request', payload: {} }).title, /^Хтось /);
  });

  test('gives every type a title and a text on one line', () => {
    for (const type of notificationTypes) {
      const { title, text } = notificationText({ type, payload: {} });

      assert.ok(title.length > 0 && text.length > 0, type);
      assert.doesNotMatch(`${title}${text}`, /\n/, type);
    }
  });
});
