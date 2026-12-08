// Written with the help of Claude
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { loadMyApplications } from '@/api/applications';
import { loadMyMatches } from '@/api/matches';
import { useSession } from '@/state/session';

// A round, an answer or an instant match may have changed the applications and matches since the screen was last open;
// the loads share a request already in flight.
export function useMatchingRefresh() {
  const { signedIn, isGuest } = useSession();
  const enabled = signedIn && !isGuest;
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      void loadMyApplications();
      void loadMyMatches();
    }, [enabled]),
  );
}
