// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { freshMatchOf } from '@/api/matches';
import EventScreen from '@/app/events/[id]';
import { useEventApplication } from '@/hooks/use-applications';
import { useEvent } from '@/hooks/use-event';
import type { Application } from '@/state/applications';
import type { Match } from '@/state/matches';

import { anEvent } from './fixtures/events';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'e1' }),
  useRouter: () => ({
    push: mockPush,
    navigate: mockNavigate,
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
    setParams: jest.fn(),
  }),
}));
jest.mock('expo-blur', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { BlurTargetView: View, BlurView: View };
});
// The bar's pulse needs reanimated's reduced-motion hook, which its Jest mock lacks; a plain button stands in for the
// bar.
jest.mock('@/components/matching/match-action-bar', () => {
  const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    MatchActionBar: ({ label, onPress }: { label: string; onPress: () => void }) => (
      <Pressable accessibilityRole="button" onPress={onPress}>
        <Text>{label}</Text>
      </Pressable>
    ),
    actionBarReach: () => 0,
  };
});
jest.mock('@/hooks/use-event', () => ({ useEvent: jest.fn() }));
jest.mock('@/hooks/use-applications', () => ({ useEventApplication: jest.fn() }));
jest.mock('@/hooks/use-matches', () => ({ useApplicationMatch: () => ({ match: undefined }) }));
jest.mock('@/hooks/use-matching-refresh', () => ({ useMatchingRefresh: () => {} }));
jest.mock('@/api/matches', () => ({ freshMatchOf: jest.fn() }));
jest.mock('@/hooks/use-profile', () => ({
  useProfile: () => ({ data: undefined, missing: false, reload: () => {} }),
}));
jest.mock('@/hooks/use-status-bar-style', () => ({ useStatusBarStyle: () => {} }));
jest.mock('@/state/session', () => ({ useSession: () => ({ isGuest: false }) }));
jest.mock('@/hooks/use-favorites', () => ({ useFavorites: () => ({ isFavorite: () => false, toggle: () => {} }) }));

// Over the 105 characters of the preview, so it is cut at the last word before them.
const LONG_DESCRIPTION =
  'Вечір камерного джазу в залах Мистецького Арсеналу: квартет виконає авторські композиції та імпровізації ' +
  'на теми класичних стандартів.';

async function showEvent(overrides: Partial<ReturnType<typeof anEvent>> = {}) {
  jest.mocked(useEvent).mockReturnValue({
    data: { ...anEvent('e1', 'Джаз-вечір'), ...overrides },
    loading: false,
    error: undefined,
    notFound: false,
    reload: () => {},
  });
  await render(<EventScreen />);
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useEventApplication).mockReturnValue({ application: undefined, reload: () => {} } as never);
});

// Right after an instant match the application is paired, but the list of matches does not have its match yet.
describe('EventScreen with a paired application', () => {
  const paired: Application = {
    id: 'a1',
    eventId: 'e1',
    sessions: [{ startsAt: '2026-10-25T17:00:00.000Z', cutoffAt: '2026-10-25T16:00:00.000Z' }],
    cutoffAt: '2026-10-25T16:00:00.000Z',
    desiredCompany: 'company',
    afterEventPlans: ['walk'],
    preferredGender: 'any',
    ageMin: 18,
    ageMax: null,
    status: 'paired',
    nextRoundAt: null,
    createdAt: '2026-10-15T09:00:00.000Z',
  };

  beforeEach(() => {
    jest.mocked(useEventApplication).mockReturnValue({ application: paired, reload: () => {} } as never);
  });

  test('opens the match once it is read, not the search screen', async () => {
    jest.mocked(freshMatchOf).mockResolvedValue({ id: 'm1', status: 'proposed' } as Match);
    await showEvent();

    await fireEvent.press(screen.getByRole('button', { name: 'Відкрити метч' }));

    expect(freshMatchOf).toHaveBeenCalledWith('a1');
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/proposal', params: { id: 'm1' } });
  });

  test('opens the search screen when the API has no match for it', async () => {
    jest.mocked(freshMatchOf).mockResolvedValue(undefined);
    await showEvent();

    await fireEvent.press(screen.getByRole('button', { name: 'Відкрити метч' }));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/events/[id]/search', params: { id: 'e1' } });
  });
});

describe('EventScreen description', () => {
  test('a long description expands with "Читати далі" and collapses with "Читати менше"', async () => {
    await showEvent({ description: LONG_DESCRIPTION });

    await fireEvent.press(screen.getByText('Читати далі'));

    expect(screen.getByText(/на теми класичних стандартів/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Читати менше'));
    expect(screen.queryByText(/на теми класичних стандартів/)).toBeNull();
    expect(screen.getByText('Читати далі')).toBeTruthy();
  });

  test('a description that fits the preview has neither link', async () => {
    await showEvent({ description: 'Камерний джаз у Мистецькому Арсеналі.' });

    expect(screen.queryByText('Читати далі')).toBeNull();
    expect(screen.queryByText('Читати менше')).toBeNull();
  });
});

describe('EventScreen "На мапі"', () => {
  test('opens the map on the venue of the event, from the map block and the venue row', async () => {
    await showEvent();

    await fireEvent.press(screen.getByRole('button', { name: 'Показати на мапі' }));
    await fireEvent.press(screen.getByText('Мистецький Арсенал'));

    expect(mockNavigate).toHaveBeenCalledTimes(2);
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: '/map', params: { venueId: 'v1' } });
  });
});

describe('EventScreen "Організатор події"', () => {
  test('shows the organizer and opens its page', async () => {
    await showEvent({ source: 'organization', organizer: { id: 'o1', name: 'Подільський кіноклуб', logo: null } });

    await fireEvent.press(screen.getByText('Подільський кіноклуб'));

    expect(screen.getByText('Організатор події')).toBeTruthy();
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/organizers/[id]', params: { id: 'o1' } });
  });

  test('is left out for an event without an organizer', async () => {
    await showEvent({ organizer: null });

    expect(screen.queryByText('Організатор події')).toBeNull();
  });
});

describe('EventScreen "Квитки та деталі"', () => {
  test('opens the provider page of an imported event', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const sourceUrl = 'https://artwizard.eu/events/jazz';
    await showEvent({ sourceUrl });

    await fireEvent.press(screen.getByRole('link', { name: 'Квитки та деталі' }));

    expect(openURL).toHaveBeenCalledWith(sourceUrl);
  });

  test('is hidden for an event without a provider page', async () => {
    await showEvent({ sourceUrl: null });

    expect(screen.queryByText('Квитки та деталі')).toBeNull();
  });
});

// "02.1 Назва і категорія" takes the height of its title, so a one-line title leaves no gap above "Про подію".
describe('EventScreen title block', () => {
  for (const title of ['Я — Мамай', 'Джаз-вечір у Мистецькому Арсеналі з квартетом і гостями з Варшави']) {
    test(`has no fixed height for "${title}"`, async () => {
      await showEvent({ title });

      const block = screen.getByRole('header', { name: title }).parent;
      const classes: string[] = block?.props.className?.split(' ') ?? [];
      expect(classes).toContain('gap-2.5');
      expect(classes.filter((name) => /^h-/.test(name))).toEqual([]);
      expect(block?.props.style?.height).toBeUndefined();
    });
  }

  test('shows the full title without a line limit', async () => {
    const title = 'Благодійний концерт хорової капели НаУКМА «Почайна» пам’яті героїв-могилянців';
    await showEvent({ title });

    expect(screen.getByRole('header', { name: title }).props.numberOfLines).toBeUndefined();
  });
});

// "1.3 Ціна" on the cover, the only place with the price: `priceLabel`, and no badge for an unknown price.
describe('EventScreen price', () => {
  test.each([
    { priceMin: 450, priceMax: null, label: '450 ₴' },
    { priceMin: 300, priceMax: 700, label: '300–700 ₴' },
    { priceMin: 0, priceMax: null, label: 'Безкоштовно' },
  ])('shows "$label" on the cover', async ({ priceMin, priceMax, label }) => {
    await showEvent({ priceMin, priceMax });

    expect(screen.getByText(label)).toBeTruthy();
  });

  test('shows no price for an unknown price', async () => {
    await showEvent({ priceMin: null, priceMax: null });

    expect(screen.queryByText(/₴|Безкоштовно/)).toBeNull();
  });
});
