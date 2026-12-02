// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import ForOrganizationsScreen from '@/app/for-organizations';
import { GuestDialog } from '@/components/guest-dialog';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), canGoBack: () => true, back: jest.fn() }),
  useFocusEffect: () => {},
  Stack: { Screen: () => null },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ForOrganizationsScreen', () => {
  test('opens the sign-up and the sign-in as an organization', async () => {
    await render(<ForOrganizationsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Зареєструватися' }));
    await fireEvent.press(screen.getByRole('link', { name: 'Увійти' }));

    expect(mockPush).toHaveBeenNthCalledWith(1, { pathname: '/sign-up', params: { account: 'organization' } });
    expect(mockPush).toHaveBeenNthCalledWith(2, { pathname: '/sign-in', params: { account: 'organization' } });
  });

  test('the guest dialog opens the sign-up of a person', async () => {
    await render(<GuestDialog visible onClose={jest.fn()} onLeave={jest.fn()} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Зареєструватися' }));

    expect(mockPush).toHaveBeenCalledWith('/sign-up');
  });
});
