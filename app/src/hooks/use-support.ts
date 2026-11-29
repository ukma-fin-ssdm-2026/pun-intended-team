// Written with the help of Claude
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { getMinimumAppVersion } from '@/api/app-version';
import { isOlderVersion, isUnsupportedBrowser } from '@/supported-versions';

export type Support = 'supported' | 'unsupported-browser' | 'update-required';

// Whether this browser or app build may run the app (FR-033). A phone build asks the API for the oldest version it still
// serves, and loads as usual while the answer is on its way or when the API cannot be reached.
export function useSupport(): Support {
  const [updateRequired, setUpdateRequired] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let current = true;
    void getMinimumAppVersion().then((minimum) => {
      if (current && minimum && isOlderVersion(Constants.expoConfig?.version, minimum)) setUpdateRequired(true);
    });
    return () => {
      current = false;
    };
  }, []);

  if (Platform.OS === 'web' && isUnsupportedBrowser()) return 'unsupported-browser';
  return updateRequired ? 'update-required' : 'supported';
}
