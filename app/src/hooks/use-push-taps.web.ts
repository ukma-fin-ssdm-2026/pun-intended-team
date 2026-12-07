// Written with the help of Claude

// The web build has no push. Metro takes this file on the web instead of use-push-taps.ts, so the web build does not
// load expo-notifications, which warns there.
export function usePushTaps(_ready: boolean): void {}
