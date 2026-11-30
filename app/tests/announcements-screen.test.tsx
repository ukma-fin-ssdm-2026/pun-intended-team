// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { ApiResult } from '@/api/public-client';
import { requestToJoinListing } from '@/api/listing-requests';
import { deleteListing, likeListing, loadAllListings, type Listing } from '@/api/listings';
import AnnouncementsScreen from '@/app/(tabs)/announcements';

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: jest.fn(), setParams: jest.fn() }),
  useFocusEffect: () => {},
}));
// The real client signs requests through the session, which needs the device's push and secure storage.
jest.mock('@/api/client', () => ({ apiClient: {} }));
jest.mock('@/api/session', () => ({ currentAccessToken: jest.fn(() => Promise.resolve(undefined)) }));
jest.mock('@/api/listings', () => ({
  loadAllListings: jest.fn(),
  likeListing: jest.fn(),
  unlikeListing: jest.fn(),
  deleteListing: jest.fn(),
}));
jest.mock('@/api/listing-requests', () => ({ requestToJoinListing: jest.fn() }));
jest.mock('@/hooks/use-event', () => ({ useEvent: () => ({ data: undefined }) }));
jest.mock('@/hooks/use-profile', () => ({
  useProfile: () => ({ data: { username: 'olena_k' }, loading: false }),
}));
jest.mock('@/state/session', () => ({
  useSession: () => ({ signedIn: true, isGuest: false, announcementsEmpty: false }),
  openGuestDialog: jest.fn(),
}));

function aListing(id: string, overrides: Partial<Listing> = {}): Listing {
  return {
    id,
    author: { username: 'taras_m', displayName: 'Тарас', photo: null },
    category: { id: 'c1', name: 'Виставки' },
    eventId: null,
    title: `Допис ${id}`,
    description: '',
    date: '2026-12-05',
    status: 'active',
    photo: null,
    place: null,
    myRequest: null,
    likeCount: 0,
    liked: false,
    ...overrides,
  };
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const likeButtons = () => screen.getAllByLabelText('Подобається');

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(likeListing).mockResolvedValue({ ok: true, data: { likeCount: 1, liked: true } });
});

describe('AnnouncementsScreen', () => {
  test('a like made while "Хочу піти" is on its way stays after the request is sent', async () => {
    jest.mocked(loadAllListings).mockResolvedValue({ ok: true, data: [aListing('l1'), aListing('l2')] });
    const request = deferred<Awaited<ReturnType<typeof requestToJoinListing>>>();
    jest.mocked(requestToJoinListing).mockReturnValue(request.promise);
    await render(<AnnouncementsScreen />);
    await screen.findByText('Допис l1');

    // The press returns the screen's promise, which waits for the request: not awaited, so the like can come first.
    void fireEvent.press(screen.getAllByText('Хочу піти')[0]);
    await waitFor(() => expect(requestToJoinListing).toHaveBeenCalledWith('l1'));
    await fireEvent.press(likeButtons()[1]);
    await waitFor(() => expect(likeButtons()[1].props.accessibilityState).toEqual({ selected: true }));
    request.resolve({ ok: true, data: { id: 'r1', status: 'pending' } } as ApiResult<never>);

    // The card and the snackbar both read "Запит надіслано".
    await waitFor(() => expect(screen.getAllByText('Запит надіслано')).toHaveLength(2));
    expect(likeButtons()[1].props.accessibilityState).toEqual({ selected: true });
    expect(likeButtons()[1].props.accessibilityValue).toEqual({ text: '1' });
  });

  test('a like made while the own post is being deleted stays after it is gone', async () => {
    jest
      .mocked(loadAllListings)
      .mockResolvedValue({
        ok: true,
        data: [aListing('l1', { author: { username: 'olena_k', displayName: 'Олена', photo: null } }), aListing('l2')],
      });
    const removal = deferred<Awaited<ReturnType<typeof deleteListing>>>();
    jest.mocked(deleteListing).mockReturnValue(removal.promise);
    await render(<AnnouncementsScreen />);
    await screen.findByText('Допис l1');

    await fireEvent.press(screen.getByLabelText('Видалити допис'));
    await fireEvent.press(screen.getByText('Видалити'));
    await fireEvent.press(likeButtons()[1]);
    await waitFor(() => expect(likeButtons()[1].props.accessibilityState).toEqual({ selected: true }));
    removal.resolve({ ok: true, data: undefined } as ApiResult<never>);

    await waitFor(() => expect(screen.queryByText('Допис l1')).toBeNull());
    expect(likeButtons()).toHaveLength(1);
    expect(likeButtons()[0].props.accessibilityState).toEqual({ selected: true });
  });
});
