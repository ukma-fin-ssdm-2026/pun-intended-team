// Written with the help of Claude
import { afterEach, describe, expect, test } from '@jest/globals';

import { isOlderVersion, isUnsupportedBrowser } from '@/supported-versions';

// FR-033
describe('isOlderVersion', () => {
  test.each([
    ['1.1.9', '1.2.0', true],
    ['1.2.0', '1.2.0', false],
    ['1.10.0', '1.9.0', false],
    ['2.0.0', '1.9.9', false],
    ['1.2', '1.2.1', true],
  ])('%s before %s is %s', (version, minimum, older) => {
    expect(isOlderVersion(version, minimum)).toBe(older);
  });

  test('does not hold back a version it cannot read', () => {
    expect(isOlderVersion(undefined, '1.2.0')).toBe(false);
    expect(isOlderVersion('dev', '1.2.0')).toBe(false);
  });
});

describe('isUnsupportedBrowser', () => {
  const at = Object.getOwnPropertyDescriptor(Array.prototype, 'at');

  afterEach(() => {
    if (at) Object.defineProperty(Array.prototype, 'at', at);
  });

  test('lets through a browser with what the app uses', () => {
    expect(isUnsupportedBrowser()).toBe(false);
  });

  test('stops a browser without Array.prototype.at', () => {
    Reflect.deleteProperty(Array.prototype, 'at');
    expect(isUnsupportedBrowser()).toBe(true);
  });
});
