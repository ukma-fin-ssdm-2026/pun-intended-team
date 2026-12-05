// Written with the help of Claude
// The event_changed notifications and the lines that tell of them (notification-texts.ts).
const ids = { eventId: 'e', applicationId: 'a' };
const moved = { from: '2026-10-22T16:00:00.000Z', to: '2026-10-22T17:00:00.000Z' };
const gone = { from: '2026-10-22T16:00:00.000Z', to: null };

export const eventChangedTexts: { name: string; payload: Record<string, unknown>; title: string; text: string }[] = [
  {
    name: 'the event is cancelled',
    payload: { ...ids, change: 'cancelled', sessions: [gone] },
    title: 'Подію скасовано',
    text: 'На жаль, цієї події не буде. Але в каталозі ще багато цікавого!',
  },
  {
    name: 'the event is cancelled with a mutual match',
    payload: { ...ids, change: 'cancelled', sessions: [gone], match: { id: 'm', cancelled: true } },
    title: 'Подію скасовано',
    text: 'Подія не відбудеться, а з нею і ваша зустріч. Обирай нову – а ми знайдемо компанію!',
  },
  {
    name: 'the shared day of a mutual match is gone',
    payload: { ...ids, change: 'rescheduled', sessions: [gone], match: { id: 'm', cancelled: true } },
    title: 'Метч скасовано',
    text: 'У день вашої зустрічі подія не відбудеться. Можна обрати інший день або іншу подію.',
  },
  {
    name: 'the time moved',
    payload: { ...ids, change: 'rescheduled', sessions: [moved] },
    title: 'Час події змінився',
    text: 'Новий час – на сторінці події.',
  },
  {
    name: 'the time moved, and the mutual match stands',
    payload: { ...ids, change: 'rescheduled', sessions: [moved], match: { id: 'm', cancelled: false } },
    title: 'Час події змінився',
    text: 'Подія почнеться в інший час, але ваш метч у силі!',
  },
  {
    name: 'the application is cancelled, since a time change left it no day',
    payload: { ...ids, change: 'rescheduled', sessions: [gone], applicationCancelled: true },
    title: 'Заявку скасовано',
    text: 'Розклад змінився, і жоден із твоїх днів більше не підходить. Подай нову заявку!',
  },
  {
    name: 'a day is gone',
    payload: { ...ids, change: 'rescheduled', sessions: [moved, gone], applicationCancelled: false },
    title: 'Розклад події змінився',
    text: 'Один із твоїх обраних днів скасовано, решта – без змін.',
  },
];
