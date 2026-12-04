// Written with the help of Claude
import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { LandingPage } from '@/components/onboarding/landing-page';
import { useEvents } from '@/hooks/use-events';

jest.mock('@/hooks/use-events', () => ({ useEvents: jest.fn() }));
// The matching radar asks for the reduced motion setting, which Reanimated's mock leaves out.
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  useReducedMotion: () => false,
}));

function links() {
  return { onSignUp: jest.fn(), onSignIn: jest.fn(), onGuest: jest.fn(), onOrganizations: jest.fn() };
}

describe('LandingPage', () => {
  test('shows the three onboarding slides as sections of one page', async () => {
    jest.mocked(useEvents).mockReturnValue({ data: undefined } as ReturnType<typeof useEvents>);

    await render(<LandingPage {...links()} />);

    for (const title of ['Обери подію, а ми знайдемо компанію', 'Як це працює', 'Безпечний простір']) {
      expect(screen.getByRole('header', { name: title })).toBeTruthy();
    }
    expect(screen.getByText('Прийми метч')).toBeTruthy();
    expect(screen.getByText('Лише для людей від 18 років')).toBeTruthy();
  });

  test('leads to sign-up, sign-in, the catalog as a guest and the organizations page', async () => {
    jest.mocked(useEvents).mockReturnValue({ data: undefined } as ReturnType<typeof useEvents>);
    const handlers = links();

    await render(<LandingPage {...handlers} />);
    for (const button of screen.getAllByRole('button', { name: 'Зареєструватися' })) await fireEvent.press(button);
    await fireEvent.press(screen.getByRole('button', { name: 'Доєднатись' }));
    for (const link of screen.getAllByRole('link', { name: 'Увійти' })) await fireEvent.press(link);
    await fireEvent.press(screen.getByRole('button', { name: 'Продовжити як гість' }));
    await fireEvent.press(screen.getByRole('link', { name: 'Продовжити як гість' }));
    for (const link of screen.getAllByRole('link', { name: 'Для організацій' })) await fireEvent.press(link);

    // Sign-up: the header, the hero and the closing section; sign-in: the header, the hero and the footer.
    expect(handlers.onSignUp).toHaveBeenCalledTimes(3);
    expect(handlers.onSignIn).toHaveBeenCalledTimes(3);
    expect(handlers.onGuest).toHaveBeenCalledTimes(2);
    expect(handlers.onOrganizations).toHaveBeenCalledTimes(2);
  });

  test('the moving event cards are hidden from screen readers', async () => {
    jest.mocked(useEvents).mockReturnValue({ data: undefined } as ReturnType<typeof useEvents>);

    await render(<LandingPage {...links()} />);

    expect(screen.queryByRole('link', { name: /Джазовий вечір/ })).toBeNull();
  });
});
