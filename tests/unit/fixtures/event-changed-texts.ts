// Written with the help of Claude
// The event_changed notifications and the lines that tell of them, the same in the push (push-content.ts) and in the
// app's inbox (app/src/state/notifications.ts). The server's and the app's tests both use these examples.
const ids = { eventId: 'e', applicationId: 'a' };
const moved = { from: '2026-10-22T16:00:00.000Z', to: '2026-10-22T17:00:00.000Z' };
const gone = { from: '2026-10-22T16:00:00.000Z', to: null };

export const eventChangedTexts: { name: string; payload: Record<string, unknown>; title: string; text: string }[] = [
  {
    name: 'the event is cancelled',
    payload: { ...ids, change: 'cancelled', sessions: [gone] },
    title: 'Подію скасовано',
    text: 'Подію з твоєї заявки скасовано.',
  },
  {
    name: 'the event is cancelled with a mutual match',
    payload: { ...ids, change: 'cancelled', sessions: [gone], match: { id: 'm', cancelled: true } },
    title: 'Подію скасовано',
    text: 'Подію з твоєї заявки скасовано, тож ваша зустріч не відбудеться.',
  },
  {
    name: 'the shared day of a mutual match is gone',
    payload: { ...ids, change: 'rescheduled', sessions: [gone], match: { id: 'm', cancelled: true } },
    title: 'Метч скасовано',
    text: 'Цього дня подія не відбудеться, тож ваша зустріч скасована.',
  },
  {
    name: 'the time moved',
    payload: { ...ids, change: 'rescheduled', sessions: [moved] },
    title: 'Час події змінився',
    text: 'Перевір новий час події.',
  },
  {
    name: 'the time moved, and the mutual match stands',
    payload: { ...ids, change: 'rescheduled', sessions: [moved], match: { id: 'm', cancelled: false } },
    title: 'Час події змінився',
    text: 'Перевір новий час події. Ваш метч у силі.',
  },
  {
    name: 'the application is cancelled, since a time change left it no day',
    payload: { ...ids, change: 'rescheduled', sessions: [gone], applicationCancelled: true },
    title: 'Заявку скасовано',
    text: 'Розклад події змінився, і в твоїй заявці не лишилося жодного дня. Можеш подати нову.',
  },
  {
    name: 'a day is gone',
    payload: { ...ids, change: 'rescheduled', sessions: [moved, gone], applicationCancelled: false },
    title: 'Розклад події змінився',
    text: 'Один із днів твоєї заявки скасовано. Перевір заявку.',
  },
];
