// Written with the help of Claude
import { publicClient } from './public-client';

// The oldest app version the API still serves; undefined when it cannot be reached, so the app loads as usual.
export async function getMinimumAppVersion(): Promise<string | undefined> {
  try {
    const { data } = await publicClient.GET('/api/v1/app-version');
    return data?.minimumVersion;
  } catch {
    return undefined;
  }
}
