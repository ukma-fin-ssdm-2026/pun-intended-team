// Written with the help of Claude
// AI Usage: shared favourite events; reviewed by Daryna Halytska.
import type { Event } from '@/api/events';
import { createStore } from '@/state/store';

// The events the account marked "В обране", the last saved first; every heart of an event reads the same entry. The API
// keeps them: api/saved-events.ts loads and changes them.
export type FavoritesState =
  { status: 'idle' | 'loading' | 'error'; events?: undefined } | { status: 'loaded'; events: Event[] };

const store = createStore<{ state: FavoritesState }>({ state: { status: 'idle' } });

// Counts sign-ins and sign-outs: a load or a change of an earlier session is dropped.
let session = 0;

export const favoritesSession = () => session;

export const useFavoritesState = () => store.use().state;
export const favoritesState = () => store.get().state;

export function setFavoritesState(state: FavoritesState, from = session) {
  if (from === session) store.set({ state });
}

export function updateFavorites(update: (events: Event[]) => Event[], from = session) {
  const current = favoritesState();
  if (current.status === 'loaded') setFavoritesState({ status: 'loaded', events: update(current.events) }, from);
}

// On sign-in and sign-out, so the next account never sees the previous one's events.
export function clearFavorites() {
  session += 1;
  store.set({ state: { status: 'idle' } });
}
