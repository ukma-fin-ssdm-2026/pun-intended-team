// Written with the help of Claude
import { describe, expect, test } from '@jest/globals';

import { formatPhoneInput, toApiPhone } from '@/auth/phone';

describe('formatPhoneInput', () => {
  const cases: [string, string][] = [
    ['+380', '+380'],
    ['+3806', '+380 6'],
    ['+380 67 1234', '+380 67 123 4'],
    ['+380 67 123 45 678', '+380 67 123 45 67'],
    // Typed out of habit, or pasted with a prefix of its own.
    ['+3800', '+380'],
    ['0671234567', '+380 67 123 45 67'],
    ['+380671234567', '+380 67 123 45 67'],
    ['380 67 123 45 67', '+380 67 123 45 67'],
    // Backspace into the prefix keeps it.
    ['+38', '+380'],
    ['', '+380'],
  ];

  for (const [typed, shown] of cases) {
    test(`shows "${typed}" as "${shown}"`, () => {
      expect(formatPhoneInput(typed)).toBe(shown);
    });
  }

  test('gives the API number once all 9 digits are in', () => {
    expect(toApiPhone(formatPhoneInput('0671234567'))).toBe('+380671234567');
    expect(toApiPhone(formatPhoneInput('067123456'))).toBeUndefined();
  });
});
