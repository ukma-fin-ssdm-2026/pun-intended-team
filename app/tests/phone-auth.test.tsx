// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { publicClient } from '@/api/public-client';
import { startSession } from '@/api/session';
import NewPasswordScreen from '@/app/new-password';
import SignInScreen from '@/app/sign-in';
import SignUpScreen from '@/app/sign-up';
import VerifyCodeScreen from '@/app/verify-code';
import { messages } from '@/auth/messages';
import { getAuthFlow, isOrganizationSignUp, startAuthFlow } from '@/state/auth-flow';

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canDismiss: () => false,
  dismissAll: jest.fn(),
};
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: () => {},
  Redirect: () => null,
  Stack: { Screen: () => null },
}));
jest.mock('@/api/public-client', () => ({
  ...jest.requireActual<typeof import('@/api/public-client')>('@/api/public-client'),
  publicClient: { POST: jest.fn() },
}));
jest.mock('@/api/session', () => ({ startSession: jest.fn() }));
// Google's own sheet is native: the button hands back a token at once.
jest.mock('@/components/auth/google-button', () => {
  const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    GoogleButton: ({ onIdToken }: { onIdToken: (token: string) => void }) => (
      <Pressable accessibilityRole="button" onPress={() => onIdToken('id-token')}>
        <Text>Продовжити з Google</Text>
      </Pressable>
    ),
  };
});

const PHONE = '+380671234567';
const tokens = { accessToken: 'access', refreshToken: 'refresh', expiresIn: 3600, tokenType: 'Bearer' };

function answer(status: number, data?: unknown, code?: string) {
  return { data, error: code ? { error: { code } } : undefined, response: { ok: status < 300, status } } as never;
}

const post = () => jest.mocked(publicClient.POST);

beforeEach(() => {
  jest.clearAllMocks();
  // Answers a test queued but did not use must not reach the next one.
  post().mockReset();
  mockParams = {};
});

describe('SignUpScreen (В5)', () => {
  // Picked in the calendar: the year, the month, then the day.
  const birthDate = '2000-05-17';

  async function fillIn(phone: string) {
    await render(<SignUpScreen />);
    await fireEvent.changeText(screen.getByLabelText('Номер телефону'), phone);
    await fireEvent.press(screen.getByRole('button', { name: 'Дата народження' }));
    await fireEvent.press(screen.getByRole('button', { name: /обрати рік і місяць/ }));
    await fireEvent.press(screen.getByRole('button', { name: '2000' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Травень' }));
    await fireEvent.press(screen.getByRole('button', { name: '17' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Готово' }));
    await fireEvent.press(
      screen.getByRole('checkbox', { name: 'Погоджуюсь з правилами спільноти та політикою конфіденційності' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Надіслати код' }));
  }

  test('sends a code to the number and opens В6 with the date of birth', async () => {
    post().mockResolvedValue(answer(202));

    await fillIn('067 123 45 67');

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/verify-code'));
    expect(post()).toHaveBeenCalledWith('/api/v1/auth/register', { body: { phone: PHONE } });
    expect(getAuthFlow()).toMatchObject({ purpose: 'register', phone: PHONE, dateOfBirth: birthDate });
    expect(isOrganizationSignUp()).toBe(false);
  });

  test('remembers a sign-up opened from "Для організацій"', async () => {
    mockParams = { account: 'organization' };
    post().mockResolvedValue(answer(202));

    await fillIn(PHONE);

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/verify-code'));
    expect(isOrganizationSignUp()).toBe(true);
  });

  test('shows an incomplete number under the field without sending it', async () => {
    await fillIn('067 123 45');

    expect(screen.getByText(messages.phone)).toBeTruthy();
    expect(post()).not.toHaveBeenCalled();
  });

  test('tells the user when the API sends no codes', async () => {
    post().mockResolvedValue(answer(503, undefined, 'PHONE_CODES_UNAVAILABLE'));

    await fillIn(PHONE);

    expect(await screen.findByText('Коди зараз не надсилаються')).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});

describe('VerifyCodeScreen (В6)', () => {
  async function enter(code: string) {
    await render(<VerifyCodeScreen />);
    await fireEvent.changeText(screen.getByDisplayValue(''), code);
    await fireEvent.press(screen.getByRole('button', { name: 'Підтвердити' }));
  }

  test('verifies the code, keeps the registration token and opens В4.2 without finishing the registration', async () => {
    startAuthFlow({ purpose: 'register', phone: PHONE, dateOfBirth: '2000-05-17' });
    post().mockResolvedValueOnce(answer(200, { accessToken: 'registration', expiresIn: 900, tokenType: 'Bearer' }));

    await enter('123456');

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/new-password'));
    expect(post()).toHaveBeenCalledTimes(1);
    expect(post()).toHaveBeenCalledWith('/api/v1/auth/verify', { body: { phone: PHONE, code: '123456' } });
    expect(getAuthFlow().registrationToken).toBe('registration');
    expect(startSession).not.toHaveBeenCalled();
  });

  test('shows a wrong code under the cells', async () => {
    startAuthFlow({ purpose: 'register', phone: PHONE, dateOfBirth: '2000-05-17' });
    post().mockResolvedValue(answer(422, undefined, 'INVALID_CODE'));

    await enter('000000');

    expect(await screen.findByText(messages.code)).toBeTruthy();
    expect(startSession).not.toHaveBeenCalled();
  });

  test('takes a reset code on to В4.2 without checking it', async () => {
    startAuthFlow({ purpose: 'reset', phone: PHONE });

    await enter('654321');

    expect(mockRouter.push).toHaveBeenCalledWith('/new-password');
    expect(getAuthFlow().code).toBe('654321');
    expect(post()).not.toHaveBeenCalled();
  });
});

describe('NewPasswordScreen (В4.2)', () => {
  async function setPassword() {
    await render(<NewPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Новий пароль'), 'long password 1');
    await fireEvent.changeText(screen.getByLabelText('Повтори пароль'), 'long password 1');
    await fireEvent.press(screen.getByRole('button', { name: 'Далі' }));
  }

  const registering = {
    purpose: 'register',
    phone: PHONE,
    dateOfBirth: '2000-05-17',
    registrationToken: 'registration',
  };

  test('finishes the registration with the date of birth and the password, then opens the profile steps', async () => {
    startAuthFlow({ ...registering, purpose: 'register' });
    post().mockResolvedValue(answer(200, tokens));

    await setPassword();

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/profile-setup'));
    expect(post()).toHaveBeenCalledWith('/api/v1/auth/complete-registration', {
      body: { dateOfBirth: '2000-05-17', password: 'long password 1' },
      headers: { Authorization: 'Bearer registration' },
    });
    expect(startSession).toHaveBeenCalledWith(tokens);
  });

  test('shows an underage refusal and does not sign in', async () => {
    startAuthFlow({ ...registering, purpose: 'register' });
    post().mockResolvedValue(answer(422, undefined, 'UNDERAGE'));

    await setPassword();

    expect(await screen.findByText(messages.underage)).toBeTruthy();
    expect(startSession).not.toHaveBeenCalled();
  });

  test("opens an organization's request instead of the profile steps", async () => {
    startAuthFlow({ ...registering, purpose: 'register', forOrganization: true });
    post().mockResolvedValue(answer(200, tokens));

    await setPassword();

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/organization/settings'));
  });
});

describe('SignInScreen (В4)', () => {
  test('shows wrong credentials under the password', async () => {
    post().mockResolvedValue(answer(401, undefined, 'INVALID_CREDENTIALS'));
    await render(<SignInScreen />);
    await fireEvent.changeText(screen.getByLabelText('Номер телефону'), '0671234567');
    await fireEvent.changeText(screen.getByLabelText('Пароль'), 'not-the-password');

    await fireEvent.press(screen.getByRole('button', { name: 'Увійти' }));

    expect(await screen.findByText(messages.credentials)).toBeTruthy();
    expect(post()).toHaveBeenCalledWith('/api/v1/auth/sign-in', {
      body: { phone: PHONE, password: 'not-the-password' },
    });
  });

  test('tells a Google account that is not linked to sign in by phone', async () => {
    post().mockResolvedValue(answer(401, undefined, 'INVALID_CREDENTIALS'));
    await render(<SignInScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Продовжити з Google' }));

    expect(await screen.findByText('Не вдалося увійти через Google')).toBeTruthy();
    expect(startSession).not.toHaveBeenCalled();
  });
});
