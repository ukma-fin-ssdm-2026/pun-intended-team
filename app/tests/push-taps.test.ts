// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';

import { readNotification } from '@/api/notifications';
import type { components } from '@/api/schema';
import { usePushTaps } from '@/hooks/use-push-taps';
import { usePushTaps as usePushTapsOnWeb } from '@/hooks/use-push-taps.web';

type Notification = components['schemas']['Notification'];

const DEFAULT_ACTION = 'expo.modules.notifications.actions.DEFAULT';

const mockRouter = { push: jest.fn(), navigate: jest.fn(), dismissAll: jest.fn(), canDismiss: jest.fn(() => false) };
let mockResponse: unknown = null;
const mockClear = jest.fn();

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  useLastNotificationResponse: () => mockResponse,
  clearLastNotificationResponse: () => mockClear(),
}));
jest.mock('@/api/notifications', () => ({ readNotification: jest.fn() }));

const read = jest.mocked(readNotification);

function tapped(notificationId: string, actionIdentifier = DEFAULT_ACTION) {
  return { actionIdentifier, notification: { request: { content: { data: { notificationId, type: 'x' } } } } };
}

function aNotification(overrides: Partial<Notification>): Notification {
  return {
    id: 'n1',
    type: 'report_received',
    payload: {},
    title: 'Скаргу отримано',
    text: 'Дякуємо. Модератор розгляне її найближчим часом.',
    readAt: null,
    createdAt: '2026-12-04T10:00:00Z',
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canDismiss.mockReturnValue(false);
  mockResponse = null;
});

describe('usePushTaps', () => {
  test('opens what the inbox row of the tapped notification opens, and reads it', async () => {
    read.mockResolvedValue({
      ok: true,
      data: aNotification({ type: 'continue_matching', payload: { applicationId: 'a1', eventId: 'e1' } }),
    });
    mockResponse = tapped('n1');

    await renderHook(() => usePushTaps(true));

    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/events/[id]/search', params: { id: 'e1' } }),
    );
    expect(read).toHaveBeenCalledWith('n1');
    expect(mockClear).toHaveBeenCalled();
  });

  test('opens the Метчі tab for a match notification, from another tab', async () => {
    read.mockResolvedValue({ ok: true, data: aNotification({ type: 'match_proposed', payload: { matchId: 'm1' } }) });
    mockResponse = tapped('n1');

    await renderHook(() => usePushTaps(true));

    await waitFor(() => expect(mockRouter.navigate).toHaveBeenCalledWith('/matches'));
    expect(mockRouter.dismissAll).not.toHaveBeenCalled();
  });

  test('closes the screens over the tabs before it opens the Метчі tab', async () => {
    read.mockResolvedValue({ ok: true, data: aNotification({ type: 'match_proposed', payload: { matchId: 'm1' } }) });
    mockRouter.canDismiss.mockReturnValue(true);
    mockResponse = tapped('n1');

    await renderHook(() => usePushTaps(true));

    await waitFor(() => expect(mockRouter.navigate).toHaveBeenCalledWith('/matches'));
    expect(mockRouter.dismissAll.mock.invocationCallOrder[0]).toBeLessThan(
      mockRouter.navigate.mock.invocationCallOrder[0] ?? 0,
    );
  });

  test('opens the inbox for a notification that leads nowhere else', async () => {
    read.mockResolvedValue({ ok: true, data: aNotification({ type: 'report_received' }) });
    mockResponse = tapped('n1');

    await renderHook(() => usePushTaps(true));

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/notifications'));
  });

  test('opens the inbox when the API does not answer', async () => {
    read.mockResolvedValue({ ok: false, status: 0, code: 'NETWORK' } as never);
    mockResponse = tapped('n1');

    await renderHook(() => usePushTaps(true));

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/notifications'));
  });

  test('waits until the screens are up and the user is signed in', async () => {
    mockResponse = tapped('n1');

    await renderHook(() => usePushTaps(false));

    expect(read).not.toHaveBeenCalled();
    expect(mockClear).not.toHaveBeenCalled();
  });

  test('does nothing without a tap', async () => {
    await renderHook(() => usePushTaps(true));

    expect(read).not.toHaveBeenCalled();
  });

  // The web build has no push and must not load expo-notifications, which warns there.
  test('does nothing on the web', async () => {
    mockResponse = tapped('n1');

    await renderHook(() => usePushTapsOnWeb(true));

    expect(read).not.toHaveBeenCalled();
    expect(mockClear).not.toHaveBeenCalled();
  });
});
