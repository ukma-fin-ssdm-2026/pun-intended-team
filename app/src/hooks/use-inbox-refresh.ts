// Written with the help of Claude
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { loadNotifications } from '@/api/notifications';
import { useSession } from '@/state/session';

// HLD I1: every 30–60 seconds while the app is open.
export const INBOX_REFRESH_MS = 45_000;

// Reads the inbox again while the app is in the foreground, and once more when it comes back to it.
export function useInboxRefresh() {
  const { signedIn, isGuest } = useSession();
  const enabled = signedIn && !isGuest;

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      timer ??= setInterval(() => void loadNotifications(), INBOX_REFRESH_MS);
    };
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    if (AppState.currentState !== 'background') start();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        if (!timer) void loadNotifications();
        start();
      } else if (state === 'background') {
        stop();
      }
    });
    return () => {
      subscription.remove();
      stop();
    };
  }, [enabled]);
}
