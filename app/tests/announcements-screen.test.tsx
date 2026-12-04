// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { ApiResult } from '@/api/public-client';
import { requestToJoinListing } from '@/api/listing-requests';
import { deleteListing, likeListing, loadAllListings, type Listing } from '@/api/listings';
import AnnouncementsScreen from '@/app/(tabs)/announcements';
import { useIsDesktop } from '@/hooks/use-is-desktop';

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
jest.mock('@/hooks/use-is-desktop', () => ({ useIsDesktop: jest.fn(() => false) }));
// The editor is checked on its own; here it only hands a published listing to the screen.
let mockOnPublished: ((listing: Listing, failure?: unknown) => void) | undefined;
jest.mock('@/components/announcements/post-composer', () => ({
  PostComposer: ({ onPublished }: { onPublished: (listing: Listing, failure?: unknown) => void }) => {
    mockOnPublished = onPublished;
    return null;
  },
}));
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
  jest.mocked(useIsDesktop).mockReturnValue(false);
});

const own = { author: { username: 'olena_k', displayName: 'Олена', photo: null } };

// Two posts of others and one of the signed-in user, loaded.
async function renderFeed() {
  jest.mocked(loadAllListings).mockResolvedValue({
    ok: true,
    data: [
      aListing('l1', { title: 'Хто на джаз?' }),
      aListing('l2', { title: 'Настолки в неділю' }),
      aListing('l3', { title: 'Кіно', ...own }),
    ],
  });
  await render(<AnnouncementsScreen />);
  await screen.findByText('Хто на джаз?');
}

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
    jest.mocked(loadAllListings).mockResolvedValue({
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

  test('offers only the tabs that do something: every post and the own ones', async () => {
    await renderFeed();

    expect(screen.getAllByRole('tab')).toHaveLength(2);
    expect(screen.queryByText('Для тебе')).toBeNull();
    expect(screen.queryByText('Поруч')).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Мої' }));

    expect(screen.getByText('Кіно')).toBeOnTheScreen();
    expect(screen.queryByText('Хто на джаз?')).toBeNull();
  });

  test('on a phone, the search narrows the feed and has no tabs of its own', async () => {
    await renderFeed();

    await fireEvent.press(screen.getByRole('button', { name: 'Пошук' }));
    expect(screen.queryByText('Популярне')).toBeNull();
    await fireEvent.changeText(screen.getByPlaceholderText('Пошук оголошень'), 'джаз');

    expect(screen.getByText('Хто на джаз?')).toBeOnTheScreen();
    expect(screen.queryByText('Настолки в неділю')).toBeNull();
  });

  test('keeps a post whose photo failed to upload and says it went out without the photo', async () => {
    await renderFeed();
    await fireEvent.press(screen.getByText('Що плануєш? Знайди компанію…'));

    await act(async () =>
      mockOnPublished?.(aListing('l4', { title: 'Новий допис', ...own }), { ok: false, status: 500 }),
    );

    expect(screen.getByText('Новий допис')).toBeOnTheScreen();
    expect(screen.getByText('Допис опубліковано без фото')).toBeOnTheScreen();
  });

  describe('on a desktop', () => {
    beforeEach(() => {
      jest.mocked(useIsDesktop).mockReturnValue(true);
    });

    test('filters the feed as the query is typed and shows it whole once cleared', async () => {
      await renderFeed();
      const field = screen.getByPlaceholderText('Пошук оголошень');

      await fireEvent.changeText(field, 'настолки');
      expect(screen.getByText('Настолки в неділю')).toBeOnTheScreen();
      expect(screen.queryByText('Хто на джаз?')).toBeNull();

      await fireEvent.changeText(field, '');
      expect(screen.getByText('Настолки в неділю')).toBeOnTheScreen();
      expect(screen.getByText('Хто на джаз?')).toBeOnTheScreen();
    });

    test('shows "Нічого не знайшли" when no post matches', async () => {
      await renderFeed();

      await fireEvent.changeText(screen.getByPlaceholderText('Пошук оголошень'), 'опера');

      expect(screen.getByText('Нічого не знайшли')).toBeOnTheScreen();
    });

    test('switches to the own posts from the left column, without tabs in the feed', async () => {
      await renderFeed();

      expect(screen.getAllByRole('tab')).toHaveLength(2);
      await fireEvent.press(screen.getByRole('tab', { name: 'Мої оголошення' }));

      expect(screen.getByText('Кіно')).toBeOnTheScreen();
      expect(screen.queryByText('Хто на джаз?')).toBeNull();
    });
  });
});
