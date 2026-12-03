// Written with the help of Claude
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react-native';

import { getMinimumAppVersion } from '@/api/app-version';
import { useSupport } from '@/hooks/use-support';

jest.mock('@/api/app-version', () => ({ getMinimumAppVersion: jest.fn() }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.2.0' } } }));

const minimumVersion = jest.mocked(getMinimumAppVersion);

// FR-033: the phone build asks the API for the oldest version it still serves.
describe('useSupport', () => {
  beforeEach(() => {
    minimumVersion.mockReset();
  });

  test('asks for an update when the build is older than the API serves', async () => {
    minimumVersion.mockResolvedValue('1.3.0');

    const { result } = await renderHook(() => useSupport());

    await waitFor(() => expect(result.current).toBe('update-required'));
  });

  test('loads as usual for a build the API still serves', async () => {
    minimumVersion.mockResolvedValue('1.2.0');

    const { result } = await renderHook(() => useSupport());

    await waitFor(() => expect(minimumVersion).toHaveBeenCalled());
    expect(result.current).toBe('supported');
  });

  test('loads as usual when the API cannot be reached', async () => {
    minimumVersion.mockResolvedValue(undefined);

    const { result } = await renderHook(() => useSupport());

    await waitFor(() => expect(minimumVersion).toHaveBeenCalled());
    expect(result.current).toBe('supported');
  });
});
