// Written with the help of Claude
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { call, publicClient } from '@/api/public-client';
import { startSession } from '@/api/session';
import { failureSnackbar, googleSnackbars } from '@/auth/messages';
import { useSnackbar } from '@/components/ui/snackbar';
import { useSignIn } from '@/hooks/use-sign-in';

// What the Google button on В4 does with the ID token. Google does not create accounts: it signs in an account that
// linked this Google account in its profile, or one registered with Google before sign-up by phone.
export function useGoogleAuth() {
  const router = useRouter();
  const openCatalog = useSignIn();
  const [loading, setLoading] = useState(false);
  const { snackbar, show, hide } = useSnackbar();

  const continueWithGoogle = useCallback(
    async function signIn(idToken: string): Promise<void> {
      hide();
      setLoading(true);
      const result = await call(() => publicClient.POST('/api/v1/auth/google', { body: { idToken } }));
      setLoading(false);
      if (result.ok) {
        await startSession(result.data);
        openCatalog();
      } else if (result.status === 401) {
        show(googleSnackbars.notLinked);
      } else if (result.status === 429) {
        router.push('/too-many-attempts');
      } else {
        show({ ...failureSnackbar(result), action: { label: 'Ще раз', onPress: () => void signIn(idToken) } });
      }
    },
    [hide, openCatalog, router, show],
  );

  return { continueWithGoogle, loading, snackbar, showSnackbar: show, hideSnackbar: hide };
}
