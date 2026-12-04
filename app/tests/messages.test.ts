// Written with the help of Claude
import { describe, expect, test } from '@jest/globals';

import { failureMessage, failureSnackbar } from '@/auth/messages';

// INTC-004: a failure says what happened and what to do next; a rate limit (SEC-007) passes in a minute.
describe('failureMessage and failureSnackbar', () => {
  test('say there is no connection when the request never reached the API', () => {
    expect(failureMessage({ ok: false, status: 0 })).toBe('Немає з’єднання. Перевір інтернет і спробуй ще раз.');
    expect(failureSnackbar({ ok: false, status: 0 })).toEqual({
      tone: 'error',
      title: 'Немає з’єднання',
      note: 'Перевір інтернет',
    });
  });

  test('say there were too many requests on a 429, and to wait a minute', () => {
    const limited = { ok: false as const, status: 429, code: 'RATE_LIMITED' };

    expect(failureMessage(limited)).toBe('Забагато запитів. Зачекай хвилину й спробуй ще раз.');
    expect(failureSnackbar(limited)).toEqual({
      tone: 'error',
      title: 'Забагато запитів',
      note: 'Спробуй ще раз за хвилину',
    });
  });

  test('fall back to the general line for any other failure', () => {
    expect(failureMessage({ ok: false, status: 500, code: 'INTERNAL_ERROR' })).toBe(
      'Щось пішло не так. Спробуй ще раз.',
    );
    expect(failureSnackbar({ ok: false, status: 503 }).title).toBe('Щось пішло не так');
  });
});
