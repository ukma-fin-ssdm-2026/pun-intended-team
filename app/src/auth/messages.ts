// Written with the help of Claude
import type { ApiResult } from '@/api/public-client';
import type { SnackbarContent } from '@/components/ui/snackbar';
import type { PictureRefusal } from '@/pictures/picked-picture';

export const messages = {
  phone: 'Перевір номер: +380 і 9 цифр',
  credentials: 'Неправильний номер або пароль',
  code: 'Код неправильний або вже не діє',
  underage: 'Nearby лише для людей від 18 років',
};

// For the failures a screen does not explain itself. A 429 is a rate limit of the API (SEC-007): it passes in a minute.
export function failureMessage(result: Extract<ApiResult<unknown>, { ok: false }>): string {
  if (result.status === 0) return 'Немає з’єднання. Перевір інтернет і спробуй ще раз.';
  if (result.status === 429) return 'Забагато запитів. Зачекай хвилину й спробуй ще раз.';
  return 'Щось пішло не так. Спробуй ще раз.';
}

// The same failures as a snackbar: a title and a one-line note.
export function failureSnackbar(result: Extract<ApiResult<unknown>, { ok: false }>): SnackbarContent {
  if (result.status === 0) return { tone: 'error', title: 'Немає з’єднання', note: 'Перевір інтернет' };
  if (result.status === 429) return { tone: 'error', title: 'Забагато запитів', note: 'Спробуй ще раз за хвилину' };
  return { tone: 'error', title: 'Щось пішло не так', note: 'Спробуй ще раз за хвилину' };
}

// An upload of a photo or a cover the API refused, or that was refused before it was sent.
export function pictureFailureSnackbar(result: Extract<ApiResult<unknown>, { ok: false }>): SnackbarContent {
  switch (result.code) {
    case 'PAYLOAD_TOO_LARGE':
      return { tone: 'error', title: 'Фото завелике', note: 'Обери фото до 10 МБ' };
    case 'UNSUPPORTED_MEDIA_TYPE':
    case 'INVALID_IMAGE':
      return { tone: 'error', title: 'Не вдалося прочитати фото', note: 'Обери фото у форматі JPEG, PNG або WebP' };
    default:
      return failureSnackbar(result);
  }
}

// A file from the gallery that cannot be uploaded, refused before the preview.
export function pictureRefusalSnackbar(refusal: PictureRefusal): SnackbarContent {
  return refusal === 'too-large'
    ? { tone: 'error', title: 'Фото завелике', note: 'Обери фото до 10 МБ' }
    : { tone: 'error', title: 'Це фото не відкрити', note: 'Обери фото у форматі JPEG, PNG або WebP' };
}

export const googleSnackbars = {
  // Expo Go, or a build without the Google client ids.
  unavailable: { tone: 'error', title: 'Вхід через Google недоступний', note: 'Ця збірка не налаштована для Google' },
  'play-services': { tone: 'error', title: 'Не вдалося відкрити Google', note: 'Онови Google Play Services' },
  other: { tone: 'error', title: 'Не вдалося увійти через Google', note: 'Спробуй ще раз' },
  // The API answers an unlinked Google account and an invalid token alike.
  notLinked: {
    tone: 'error',
    title: 'Не вдалося увійти через Google',
    note: 'Увійди з номером і прив’яжи Google у профілі',
  },
} satisfies Record<string, SnackbarContent>;

// Registration and password reset while the API sends no codes.
export const codesUnavailableSnackbar: SnackbarContent = {
  tone: 'error',
  title: 'Коди зараз не надсилаються',
  note: 'Спробуй трохи пізніше',
};
