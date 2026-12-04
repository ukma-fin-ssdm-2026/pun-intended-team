// Written with the help of Claude
import { useCallback, useEffect } from 'react';

import type { Event } from '@/api/events';
import { loadSavedEvents, setEventSaved } from '@/api/saved-events';
import { failureSnackbar } from '@/auth/messages';
import type { SnackbarContent } from '@/components/ui/snackbar';
import { favoritesState, useFavoritesState } from '@/state/favorites';
import { openGuestDialog, useSession } from '@/state/session';

// The account's saved events, shared by every heart and П6; loaded on first use. `toggle` shows why a call failed.
export function useFavorites(show: (snackbar: SnackbarContent) => void) {
  const state = useFavoritesState();
  // A guest has no saved events, and its token gets a 401 here.
  const { signedIn, isGuest } = useSession();
  const enabled = signedIn && !isGuest;

  useEffect(() => {
    if (enabled && favoritesState().status === 'idle') void loadSavedEvents();
  }, [enabled, state.status]);

  const toggle = useCallback(
    async (event: Event) => {
      if (!enabled) {
        openGuestDialog();
        return;
      }
      const result = await setEventSaved(event, !isSaved(favoritesState().events, event.id));
      if (!result || result.ok) return;
      show(
        result.status === 404
          ? { tone: 'error', title: 'Події вже немає', note: 'Її не можна зберегти' }
          : failureSnackbar(result),
      );
    },
    [enabled, show],
  );

  const events = enabled ? state.events : undefined;
  return {
    events: events ?? [],
    isFavorite: (eventId: string) => isSaved(events, eventId),
    loading: enabled && (state.status === 'idle' || state.status === 'loading'),
    error: enabled && state.status === 'error',
    reload: () => void loadSavedEvents(),
    toggle,
  };
}

function isSaved(events: Event[] | undefined, eventId: string): boolean {
  return events?.some(({ id }) => id === eventId) ?? false;
}
