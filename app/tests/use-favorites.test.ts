// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { apiClient } from '@/api/client';
import { useFavorites } from '@/hooks/use-favorites';
import { clearFavorites } from '@/state/favorites';
import { openGuestDialog } from '@/state/session';

import { anEvent } from './fixtures/events';

jest.mock('@/api/client', () => ({ apiClient: { GET: jest.fn(), PUT: jest.fn(), DELETE: jest.fn() } }));
const mockSession = { isGuest: false, signedIn: true };
jest.mock('@/state/session', () => ({ useSession: () => mockSession, openGuestDialog: jest.fn() }));

const api = apiClient as unknown as Record<'GET' | 'PUT' | 'DELETE', jest.Mock<() => Promise<unknown>>>;
const jazz = anEvent('e1', 'Джаз-вечір');
const lecture = anEvent('e2', 'Лекція');
const done = { response: { ok: true, status: 204 } };
const failed = (status: number) => ({ response: { ok: false, status } });
const page = (items: unknown[]) => ({ data: { items, page: { hasMore: false } }, response: { ok: true, status: 200 } });

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((settle) => (resolve = settle));
  return { promise, resolve };
}

async function loaded(events = [lecture], show = jest.fn()) {
  api.GET.mockResolvedValue(page(events));
  const { result } = await renderHook(() => useFavorites(show));
  await waitFor(() => expect(result.current.loading).toBe(false));
  return { result, show };
}

beforeEach(() => {
  jest.resetAllMocks();
  mockSession.isGuest = false;
  mockSession.signedIn = true;
  clearFavorites();
});

describe('useFavorites', () => {
  test('loads the events the account saved', async () => {
    const { result } = await loaded();

    expect(result.current.events).toEqual([lecture]);
    expect(result.current.isFavorite('e2')).toBe(true);
    expect(result.current.isFavorite('e1')).toBe(false);
  });

  test('turns the heart before the API answers, and ignores a second tap until then', async () => {
    const { result } = await loaded();
    const answer = deferred<unknown>();
    api.PUT.mockReturnValue(answer.promise);

    let saving: Promise<void> = Promise.resolve();
    await act(async () => {
      saving = result.current.toggle(jazz);
      await result.current.toggle(jazz);
    });

    expect(result.current.events).toEqual([jazz, lecture]);
    await act(async () => {
      answer.resolve(done);
      await saving;
    });
    expect(result.current.isFavorite('e1')).toBe(true);
    expect(api.PUT).toHaveBeenCalledTimes(1);
    expect(api.DELETE).not.toHaveBeenCalled();
  });

  test('takes the heart back and shows why when saving fails', async () => {
    const { result, show } = await loaded();
    api.PUT.mockResolvedValue(failed(500));

    await act(() => result.current.toggle(jazz));

    expect(result.current.events).toEqual([lecture]);
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ tone: 'error' }));
  });

  test('puts an event back in its place when removing it fails', async () => {
    const { result } = await loaded([jazz, lecture]);
    api.DELETE.mockResolvedValue(failed(500));

    await act(() => result.current.toggle(jazz));

    expect(result.current.events).toEqual([jazz, lecture]);
  });

  test('removes a saved event', async () => {
    const { result } = await loaded([jazz, lecture]);
    api.DELETE.mockResolvedValue(done);

    await act(() => result.current.toggle(jazz));

    expect(result.current.events).toEqual([lecture]);
  });

  test('opens the sign-in dialog for a guest and asks the API for nothing', async () => {
    mockSession.isGuest = true;
    const { result } = await renderHook(() => useFavorites(jest.fn()));

    await act(() => result.current.toggle(jazz));

    expect(openGuestDialog).toHaveBeenCalled();
    expect(api.GET).not.toHaveBeenCalled();
    expect(api.PUT).not.toHaveBeenCalled();
  });

  test('drops what an earlier account loaded', async () => {
    const first = deferred<unknown>();
    api.GET.mockReturnValueOnce(first.promise).mockResolvedValue(page([]));
    const { result } = await renderHook(() => useFavorites(jest.fn()));

    await act(async () => clearFavorites());
    await act(async () => first.resolve(page([jazz])));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events).toEqual([]);
  });
});
