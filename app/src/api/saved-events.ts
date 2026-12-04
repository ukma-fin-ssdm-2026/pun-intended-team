// Written with the help of Claude
import { favoritesSession, favoritesState, setFavoritesState, updateFavorites } from '@/state/favorites';

import { allPages, PAGE_SIZE } from './all-pages';
import { apiClient } from './client';
import type { Event } from './events';
import { call, type ApiResult } from './public-client';

let loading: { session: number; result: Promise<ApiResult<Event[]>> } | undefined;

// Screens and taps that ask at once share one load.
export function loadSavedEvents(): Promise<ApiResult<Event[]>> {
  const session = favoritesSession();
  if (loading?.session !== session) {
    const started = { session, result: load(session) };
    loading = started;
    void started.result.finally(() => {
      if (loading === started) loading = undefined;
    });
  }
  return loading.result;
}

async function load(session: number): Promise<ApiResult<Event[]>> {
  setFavoritesState({ status: 'loading' }, session);
  const result = await allPages((offset) =>
    call(() => apiClient.GET('/api/v1/me/saved-events', { params: { query: { limit: PAGE_SIZE, offset } } })),
  );
  setFavoritesState(result.ok ? { status: 'loaded', events: result.data } : { status: 'error' }, session);
  return result;
}

const pending = new Set<string>();

// Turns the heart at once; a failed call turns it back. Gives nothing for a tap that is ignored: a second one while the
// call runs, or one whose account has signed out.
export async function setEventSaved(event: Event, saved: boolean): Promise<ApiResult<unknown> | undefined> {
  const session = favoritesSession();
  const key = `${session}:${event.id}`;
  if (pending.has(key)) return undefined;
  pending.add(key);
  try {
    // Before the list is loaded it is not known whether the event is saved.
    if (favoritesState().status !== 'loaded') {
      const loaded = await loadSavedEvents();
      if (!loaded.ok) return loaded;
    }
    const before = favoritesState().events;
    if (session !== favoritesSession() || !before) return undefined;

    const index = before.findIndex(({ id }) => id === event.id);
    if (index >= 0 === saved) return undefined;
    const without = (events: Event[]) => events.filter(({ id }) => id !== event.id);
    updateFavorites((events) => (saved ? [event, ...without(events)] : without(events)), session);

    const params = { path: { id: event.id } };
    const result = await call(() =>
      saved
        ? apiClient.PUT('/api/v1/events/{id}/save', { params })
        : apiClient.DELETE('/api/v1/events/{id}/save', { params }),
    );
    if (!result.ok) {
      updateFavorites((events) => {
        const rest = without(events);
        return saved ? rest : [...rest.slice(0, index), before[index], ...rest.slice(index)];
      }, session);
    }
    return result;
  } finally {
    pending.delete(key);
  }
}
