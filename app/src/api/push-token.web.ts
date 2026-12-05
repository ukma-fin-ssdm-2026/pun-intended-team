// Written with the help of Claude

// The web build has no push and shows the inbox only. Metro takes this file on the web instead of push-token.ts, so the
// web build does not load expo-notifications, which warns there.
export async function registerPushToken(): Promise<void> {}
