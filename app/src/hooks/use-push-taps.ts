// Written with the help of Claude
import * as Notifications from 'expo-notifications';
import { useRouter, type ImperativeRouter } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { readNotification } from '@/api/notifications';
import { notificationHref } from '@/state/notifications';

// A push carries only the notification's id, so the API is asked for the notification. Without a target, or when the
// API does not answer, the inbox opens.
async function openPushed(router: ImperativeRouter, id: string) {
  const result = await readNotification(id);
  const href = (result.ok && notificationHref(result.data)) || '/notifications';
  if (href !== '/matches') {
    router.push(href);
    return;
  }
  // The app may be on another tab, where `dismissTo` does nothing, so the screens over the tabs are closed first.
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href);
}

// A tapped push opens what its inbox row opens, also when the tap started the app. `ready` once the screens are
// mounted and the user is signed in.
function usePushTapsOnDevice(ready: boolean) {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || response?.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    Notifications.clearLastNotificationResponse();
    const notificationId = response.notification.request.content.data?.notificationId;
    if (typeof notificationId === 'string') void openPushed(router, notificationId);
  }, [ready, response, router]);
}

// The web build has no push.
export const usePushTaps = Platform.OS === 'web' ? (_ready: boolean) => {} : usePushTapsOnDevice;
