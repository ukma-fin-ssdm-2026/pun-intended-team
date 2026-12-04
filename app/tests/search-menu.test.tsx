// Written with the help of Claude
import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SearchMenuSheet } from '@/components/matching/search-menu';

describe('SearchMenuSheet', () => {
  test('each row acts on one press, "Як працює метчинг" too', async () => {
    const actions = { onClose: jest.fn(), onChangeRequest: jest.fn(), onExplain: jest.fn(), onLeave: jest.fn() };
    await render(<SearchMenuSheet visible {...actions} />);

    await fireEvent.press(screen.getByRole('button', { name: /Змінити побажання/ }));
    await fireEvent.press(screen.getByRole('button', { name: /Як працює метчинг/ }));
    await fireEvent.press(screen.getByRole('button', { name: /Вийти з підбору/ }));

    expect(actions.onChangeRequest).toHaveBeenCalledTimes(1);
    expect(actions.onExplain).toHaveBeenCalledTimes(1);
    expect(actions.onLeave).toHaveBeenCalledTimes(1);
  });
});
