// Written with the help of Claude
import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { FiltersSheet } from '@/components/filters-sheet';
import { locateUser, type LocateResult } from '@/location';
import { resetFilters } from '@/state/catalog-filters';

import { anEvent } from './fixtures/events';

jest.mock('@/location', () => ({ locateUser: jest.fn() }));

const categories = [
  { id: 'c1', name: 'Концерти' },
  { id: 'c2', name: 'Виставки' },
];

async function pickDistance(radius: string, result: LocateResult) {
  jest.mocked(locateUser).mockResolvedValue(result);
  await render(<FiltersSheet visible onClose={() => {}} events={[]} categories={categories} />);
  await fireEvent.press(screen.getByRole('button', { name: radius }));
  await fireEvent.press(screen.getByRole('button', { name: 'Дозволити' }));
}

const radii = ['До 1 км', 'До 3 км', 'До 5 км', 'До 10 км'];

const selected = (name: string) => screen.getByRole('button', { name }).props.accessibilityState?.selected;

describe('FiltersSheet', () => {
  afterEach(async () => {
    await act(resetFilters);
    jest.mocked(locateUser).mockReset();
  });

  test('counts every loaded event when nothing is picked', async () => {
    const events = [anEvent('e1', 'Концерт'), anEvent('e2', 'Виставка'), anEvent('e3', 'Лекція')];

    await render(<FiltersSheet visible onClose={() => {}} events={events} categories={categories} />);

    expect(screen.getByRole('button', { name: `Показати ${events.length} події` })).toBeTruthy();
  });

  test('keeps the last count while the events of new filters load', async () => {
    const before = [anEvent('e1', 'Концерт'), anEvent('e2', 'Виставка')];
    const after = [anEvent('e3', 'Лекція')];
    const sheet = (events: typeof before, loading: boolean) => (
      <FiltersSheet visible onClose={() => {}} events={events} loading={loading} categories={categories} />
    );

    await render(sheet(before, false));
    await screen.rerender(sheet([], true));
    expect(screen.getByRole('button', { name: 'Показати 2 події' })).toBeTruthy();

    await screen.rerender(sheet(after, false));
    expect(screen.getByRole('button', { name: 'Показати 1 подію' })).toBeTruthy();
  });

  test('shows no district chips in "Де"', async () => {
    await render(<FiltersSheet visible onClose={() => {}} events={[]} categories={categories} />);

    for (const district of ['Центр', 'Поділ', 'Печерськ', 'Лівий берег']) {
      expect(screen.queryByRole('button', { name: district })).toBeNull();
    }
  });

  test('picks several categories', async () => {
    await render(<FiltersSheet visible onClose={() => {}} events={[]} categories={categories} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Концерти' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Виставки' }));

    expect([selected('Концерти'), selected('Виставки')]).toEqual([true, true]);
  });

  test('always shows the distance chips with none picked and no "Поруч зі мною"', async () => {
    await render(<FiltersSheet visible onClose={() => {}} events={[]} categories={categories} />);

    expect(radii.map(selected)).toEqual([false, false, false, false]);
    expect(screen.queryByRole('button', { name: 'Поруч зі мною' })).toBeNull();
  });

  test('asks for the location only after "Дозволити" and then applies the tapped distance', async () => {
    await pickDistance('До 5 км', { status: 'located', point: { lat: 50.45, lng: 30.524 } });

    expect(locateUser).toHaveBeenCalledTimes(1);
    expect(radii.map(selected)).toEqual([false, false, true, false]);
  });

  test('switches the distance without asking again and turns it off on a second tap', async () => {
    await pickDistance('До 5 км', { status: 'located', point: { lat: 50.45, lng: 30.524 } });

    await fireEvent.press(screen.getByRole('button', { name: 'До 1 км' }));
    expect(radii.map(selected)).toEqual([true, false, false, false]);

    await fireEvent.press(screen.getByRole('button', { name: 'До 1 км' }));
    expect(radii.map(selected)).toEqual([false, false, false, false]);
    expect(locateUser).toHaveBeenCalledTimes(1);
  });

  test('explains a refused permission and picks no distance', async () => {
    await pickDistance('До 3 км', { status: 'denied' });

    expect(screen.getByText(/Без доступу до геолокації/)).toBeTruthy();
    expect(radii.map(selected)).toEqual([false, false, false, false]);
  });

  test('narrows the count by the picked price and clears it on a second tap', async () => {
    const events = [
      { ...anEvent('e1', 'Концерт'), priceMin: 0 },
      { ...anEvent('e2', 'Виставка'), priceMin: 300 },
      { ...anEvent('e3', 'Лекція'), priceMin: null },
    ];
    await render(<FiltersSheet visible onClose={() => {}} events={events} categories={categories} />);

    await fireEvent.press(screen.getByRole('button', { name: 'До 500 ₴' }));
    expect(screen.getByRole('button', { name: 'Показати 2 події' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Безкоштовно' }));
    expect(screen.getByRole('button', { name: 'Показати 1 подію' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Безкоштовно' }));
    expect(screen.getByRole('button', { name: 'Показати 3 події' })).toBeTruthy();
  });

  test('"Скинути" clears the price and the distance', async () => {
    await pickDistance('До 3 км', { status: 'located', point: { lat: 50.45, lng: 30.524 } });
    await fireEvent.press(screen.getByRole('button', { name: 'До 200 ₴' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Скинути' }));

    expect(selected('До 200 ₴')).toBe(false);
    expect(radii.map(selected)).toEqual([false, false, false, false]);
  });

  test('never asks for the location when "Не зараз" is pressed', async () => {
    await render(<FiltersSheet visible onClose={() => {}} events={[]} categories={categories} />);

    await fireEvent.press(screen.getByRole('button', { name: 'До 3 км' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Не зараз' }));

    expect(locateUser).not.toHaveBeenCalled();
  });
});
