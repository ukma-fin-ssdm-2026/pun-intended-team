// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { acceptMatch } from '@/api/matches';
import ProposalScreen from '@/app/proposal';
import { useMatch } from '@/hooks/use-matches';
import type { Match } from '@/state/matches';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ id: 'm1' }),
  useRouter: () => ({ replace: mockReplace, dismissTo: jest.fn(), push: jest.fn() }),
}));
// The screen's motion asks for the reduced motion setting, which Reanimated's mock leaves out.
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  useReducedMotion: () => true,
}));
jest.mock('@/api/matches', () => ({ acceptMatch: jest.fn(), declineMatch: jest.fn() }));
jest.mock('@/hooks/use-matches', () => ({ useMatch: jest.fn() }));
jest.mock('@/hooks/use-event', () => ({ useEvent: () => ({ data: undefined }) }));
jest.mock('@/hooks/use-profile', () => ({ useProfile: () => ({ data: undefined }) }));
jest.mock('@/hooks/use-status-bar-style', () => ({ useStatusBarStyle: () => {} }));
jest.mock('@/components/matching/proposal-card', () => ({ ProposalCard: () => null }));
jest.mock('@/components/matching/report-flow', () => ({ ReportFlow: () => null, reportedUser: () => undefined }));
jest.mock('@/components/matching/decline-match-dialog', () => ({ DeclineMatchDialog: () => null }));
// The swipe is a gesture; a button that accepts stands in for it.
jest.mock('@/components/matching/swipe-accept', () => ({
  SwipeAccept: ({ onAccept }: { onAccept: () => void }) => {
    const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <Pressable accessibilityRole="button" onPress={onAccept}>
        <Text>Погоджуюсь</Text>
      </Pressable>
    );
  },
}));

const aMatch = (status: Match['status']) =>
  ({
    id: 'm1',
    eventId: 'e1',
    status,
    days: [{ startsAt: '2026-12-18T10:00:00.000Z' }],
    partner: { displayName: 'Оля' },
  }) as unknown as Match;

function listed(status: Match['status']) {
  jest.mocked(useMatch).mockReturnValue({ match: aMatch(status), loaded: true } as ReturnType<typeof useMatch>);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ProposalScreen', () => {
  // The user accepted earlier and opened the match again; the other user accepts while it is open.
  test('opens the contacts when the other user accepts while the screen is open', async () => {
    listed('accepted');
    const { rerender } = await render(<ProposalScreen />);
    expect(screen.getByText('Згоду надіслано, чекаємо на відповідь')).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();

    listed('mutual');
    await rerender(<ProposalScreen />);

    expect(mockReplace).toHaveBeenCalledWith({ pathname: '/mutual', params: { id: 'm1' } });
  });

  test('shows its own answer first when accepting here makes the match mutual', async () => {
    listed('proposed');
    let answer: (value: Awaited<ReturnType<typeof acceptMatch>>) => void = () => {};
    jest.mocked(acceptMatch).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { rerender } = await render(<ProposalScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Погоджуюсь' }));
    // The answer puts the mutual match in the list before the screen hears back.
    listed('mutual');
    await rerender(<ProposalScreen />);

    expect(mockReplace).not.toHaveBeenCalled();
    answer({ ok: true, status: 200, data: aMatch('mutual') } as Awaited<ReturnType<typeof acceptMatch>>);
  });
});
