// Written with the help of Claude
import { useCallback, useState } from 'react';

import { apiClient } from '@/api/client';
import { call } from '@/api/public-client';
import { failureSnackbar } from '@/auth/messages';
import { GoogleButton } from '@/components/auth/google-button';
import type { SnackbarContent } from '@/components/ui/snackbar';
import { profileState, setProfile } from '@/state/profile';

const linkGoogleSnackbars: Record<string, SnackbarContent> = {
  GOOGLE_ACCOUNT_TAKEN: {
    tone: 'error',
    title: 'Google-акаунт уже зайнятий',
    note: 'Він прив’язаний до іншого профілю',
  },
  GOOGLE_ALREADY_LINKED: { tone: 'error', title: 'Google уже прив’язано', note: 'До профілю прив’язаний інший акаунт' },
};

// Not in Figma: links a Google account, which the Google button on В4 then signs in with. The answer has no body, so
// the stored profile is marked as linked here, and the screens showing it update without loading it again.
export function LinkGoogle({ onResult }: Readonly<{ onResult: (snackbar: SnackbarContent) => void }>) {
  const [loading, setLoading] = useState(false);
  const link = useCallback(
    async (idToken: string) => {
      setLoading(true);
      const result = await call(() => apiClient.PUT('/api/v1/me/google', { body: { idToken } }));
      setLoading(false);
      const current = profileState();
      if (result.ok && current.status === 'loaded') setProfile({ ...current.profile, googleLinked: true });
      onResult(
        result.ok
          ? { title: 'Google прив’язано', note: 'Тепер можна входити через нього' }
          : ((result.code ? linkGoogleSnackbars[result.code] : undefined) ?? failureSnackbar(result)),
      );
    },
    [onResult],
  );

  return (
    <GoogleButton
      variant="light"
      label="Прив’язати Google акаунт"
      loading={loading}
      onIdToken={(idToken) => void link(idToken)}
      onFailure={onResult}
    />
  );
}
