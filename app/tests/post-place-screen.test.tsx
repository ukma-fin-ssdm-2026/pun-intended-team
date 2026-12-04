// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { describePlace, searchPlaces, type PlaceSuggestion } from '@/api/places';
import PostPlaceScreen from '@/app/post-place';
import { clearPickedPlace, pickedPlace } from '@/state/post-place';

const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  Redirect: () => null,
  useRouter: () => ({ back: mockBack, replace: jest.fn(), canGoBack: () => true }),
}));
jest.mock('@/api/places', () => ({ describePlace: jest.fn(), searchPlaces: jest.fn() }));
// The native map cannot render in Jest; the test moves it by calling onMove.
let mockMove: (point: { lat: number; lng: number }) => void = () => {};
let mockTarget: { lat: number; lng: number } | undefined;
jest.mock('@/components/map/point-picker-map', () => ({
  PointPickerMap: ({
    onMove,
    target,
  }: {
    onMove: (point: { lat: number; lng: number }) => void;
    target?: { lat: number; lng: number };
  }) => {
    mockMove = onMove;
    mockTarget = target;
    return null;
  },
}));
jest.mock('@/hooks/use-status-bar-style', () => ({ useStatusBarStyle: () => {} }));
jest.mock('@/state/session', () => ({ useSession: () => ({ isGuest: false }) }));

beforeEach(() => {
  jest.clearAllMocks();
  clearPickedPlace();
});

describe('PostPlaceScreen', () => {
  test('shows what is at the map centre and returns it to the editor', async () => {
    jest.mocked(describePlace).mockResolvedValue({
      ok: true,
      data: { name: 'Мистецький Арсенал', address: 'вулиця Лаврська, 10-12' },
    });
    await render(<PostPlaceScreen />);

    expect(await screen.findByText('Мистецький Арсенал', {}, { timeout: 2000 })).toBeOnTheScreen();
    expect(screen.getByText('вулиця Лаврська, 10-12')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Обрати місце' }));

    expect(pickedPlace()).toEqual({
      name: 'Мистецький Арсенал',
      address: 'вулиця Лаврська, 10-12',
      location: { lat: 50.4501, lng: 30.5234 },
    });
    expect(mockBack).toHaveBeenCalled();
  });

  test('looks up only the point the map rested on', async () => {
    jest.mocked(describePlace).mockResolvedValue({ ok: true, data: { name: 'Арсенал', address: '' } });
    await render(<PostPlaceScreen />);

    mockMove({ lat: 50.44, lng: 30.55 });
    mockMove({ lat: 50.43, lng: 30.56 });

    expect(await screen.findByText('Арсенал', {}, { timeout: 2000 })).toBeOnTheScreen();
    expect(describePlace).toHaveBeenCalledTimes(1);
    expect(describePlace).toHaveBeenCalledWith({ lat: 50.43, lng: 30.56 });
  });

  test('lets the user name the place when the lookup fails', async () => {
    jest.mocked(describePlace).mockResolvedValue({ ok: false, status: 503, code: 'PLACE_LOOKUP_UNAVAILABLE' });
    await render(<PostPlaceScreen />);

    const field = await screen.findByLabelText('Назва місця', {}, { timeout: 2000 });
    expect(screen.getByRole('button', { name: 'Обрати місце' })).toBeDisabled();
    await fireEvent.changeText(field, 'Лавка біля фонтану');
    await fireEvent.press(screen.getByRole('button', { name: 'Обрати місце' }));

    expect(pickedPlace()).toEqual({
      name: 'Лавка біля фонтану',
      address: '',
      location: { lat: 50.4501, lng: 30.5234 },
    });
  });

  describe('search', () => {
    const kultMotiv: PlaceSuggestion = {
      name: 'КультМотив',
      address: 'вулиця Хорива, 39, Подільський район',
      location: { lat: 50.4669, lng: 30.5115 },
      venueId: '3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b',
    };

    test('moves the map to a picked suggestion and names the place after it', async () => {
      jest.mocked(describePlace).mockResolvedValue({ ok: true, data: { name: 'Десь', address: '' } });
      jest.mocked(searchPlaces).mockResolvedValue({ ok: true, data: { items: [kultMotiv] } });
      await render(<PostPlaceScreen />);

      await fireEvent.changeText(screen.getByPlaceholderText('Пошук адреси'), 'культ');
      await fireEvent.press(await screen.findByRole('button', { name: /КультМотив/ }, { timeout: 2000 }));

      expect(searchPlaces).toHaveBeenCalledWith('культ');
      expect(mockTarget).toEqual(kultMotiv.location);
      // The map settles on the place; the suggestion keeps naming it.
      mockMove({ lat: 50.46691, lng: 30.51149 });
      await fireEvent.press(screen.getByRole('button', { name: 'Обрати місце' }));
      expect(pickedPlace()).toEqual({ name: kultMotiv.name, address: kultMotiv.address, location: expect.anything() });
    });

    test('asks nothing for one character', async () => {
      jest.mocked(describePlace).mockResolvedValue({ ok: true, data: { name: 'Десь', address: '' } });
      await render(<PostPlaceScreen />);

      await fireEvent.changeText(screen.getByPlaceholderText('Пошук адреси'), 'к');
      await new Promise((resolve) => setTimeout(resolve, 600));

      expect(searchPlaces).not.toHaveBeenCalled();
    });

    test('says when nothing is found', async () => {
      jest.mocked(describePlace).mockResolvedValue({ ok: true, data: { name: 'Десь', address: '' } });
      jest.mocked(searchPlaces).mockResolvedValue({ ok: true, data: { items: [] } });
      await render(<PostPlaceScreen />);

      await fireEvent.changeText(screen.getByPlaceholderText('Пошук адреси'), 'ґґґ');

      expect(await screen.findByText(/Нічого не знайшли в Києві/, {}, { timeout: 2000 })).toBeOnTheScreen();
    });

    test('shows a snackbar when the search fails', async () => {
      jest.mocked(describePlace).mockResolvedValue({ ok: true, data: { name: 'Десь', address: '' } });
      jest.mocked(searchPlaces).mockResolvedValue({ ok: false, status: 503, code: 'PLACE_LOOKUP_UNAVAILABLE' });
      await render(<PostPlaceScreen />);

      await fireEvent.changeText(screen.getByPlaceholderText('Пошук адреси'), 'культ');

      expect(await screen.findByText('Пошук місця не вдався', {}, { timeout: 2000 })).toBeOnTheScreen();
    });
  });

  test('cuts a long looked-up name and address to what the API takes, and still lets the user pick it', async () => {
    const name = `${'Н'.repeat(99)} ${'а'.repeat(50)}`;
    const address = 'в'.repeat(250);
    jest.mocked(describePlace).mockResolvedValue({ ok: true, data: { name, address } });
    await render(<PostPlaceScreen />);

    await screen.findByText(address, {}, { timeout: 2000 });
    const pick = screen.getByRole('button', { name: 'Обрати місце' });
    expect(pick).toBeEnabled();
    await fireEvent.press(pick);

    // The name is cut at 100 characters, right after a space, and the space is trimmed off.
    expect(pickedPlace()).toEqual({
      name: 'Н'.repeat(99),
      address: 'в'.repeat(200),
      location: { lat: 50.4501, lng: 30.5234 },
    });
  });

  test('keeps a typed name to 100 characters', async () => {
    jest.mocked(describePlace).mockResolvedValue({ ok: false, status: 404, code: 'NOT_FOUND' });
    await render(<PostPlaceScreen />);

    const field = await screen.findByLabelText('Назва місця', {}, { timeout: 2000 });
    expect(field.props.maxLength).toBe(100);
  });
});
