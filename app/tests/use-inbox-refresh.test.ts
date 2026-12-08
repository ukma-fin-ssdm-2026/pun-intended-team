// Written with the help of Claude
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { loadNotifications } from '@/api/notifications';
import { INBOX_REFRESH_MS, useInboxRefresh } from '@/hooks/use-inbox-refresh';
import { useSession } from '@/state/session';

jest.mock('@/api/notifications', () => ({ loadNotifications: jest.fn(() => Promise.resolve()) }));
jest.mock('@/state/session', () => ({ useSession: jest.fn() }));

const load = jest.mocked(loadNotifications);
let changeState: (state: AppStateStatus) => void;

beforeEach(() => {
  jest.useFakeTimers();
  load.mockClear();
  jest.mocked(useSession).mockReturnValue({ signedIn: true, isGuest: false } as ReturnType<typeof useSession>);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeState = listener;
    return { remove: () => {} };
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useInboxRefresh', () => {
  test('reads the inbox again every 45 seconds while the app is open', async () => {
    await renderHook(() => useInboxRefresh());

    jest.advanceTimersByTime(INBOX_REFRESH_MS * 2);

    expect(load).toHaveBeenCalledTimes(2);
  });

  test('stops in the background and reads the inbox at once on coming back', async () => {
    await renderHook(() => useInboxRefresh());

    changeState('background');
    jest.advanceTimersByTime(INBOX_REFRESH_MS * 2);
    expect(load).not.toHaveBeenCalled();

    changeState('active');
    expect(load).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(INBOX_REFRESH_MS);
    expect(load).toHaveBeenCalledTimes(2);
  });

  test('reads nothing for a guest, who has no inbox', async () => {
    jest.mocked(useSession).mockReturnValue({ signedIn: false, isGuest: true } as ReturnType<typeof useSession>);
    await renderHook(() => useInboxRefresh());

    jest.advanceTimersByTime(INBOX_REFRESH_MS * 2);

    expect(load).not.toHaveBeenCalled();
  });

  test('stops when the account signs out', async () => {
    const { rerender } = await renderHook(() => useInboxRefresh());

    jest.mocked(useSession).mockReturnValue({ signedIn: false, isGuest: false } as ReturnType<typeof useSession>);
    await rerender({});
    jest.advanceTimersByTime(INBOX_REFRESH_MS * 2);

    expect(load).not.toHaveBeenCalled();
  });
});
