// Written with the help of Claude
import { useEffect, useRef, useState } from 'react';

import { searchPlaces, type PlaceSuggestion } from '@/api/places';

// The text is searched once typing has paused this long, and only from this many characters, as the API takes.
export const SEARCH_DELAY_MS = 400;
export const SEARCH_MIN_LENGTH = 2;

export type PlaceSearch =
  { status: 'idle' | 'loading' | 'failed'; items?: undefined } | { status: 'done'; items: PlaceSuggestion[] };

const IDLE: PlaceSearch = { status: 'idle' };
const LOADING: PlaceSearch = { status: 'loading' };

/** The place picker's suggestions for `text`; idle for a shorter text. Only the answer for the latest text is kept. */
export function usePlaceSearch(text: string): PlaceSearch {
  const query = text.trim();
  const [answer, setAnswer] = useState<{ query: string; search: PlaceSearch }>();
  const latest = useRef(0);

  useEffect(() => {
    const request = ++latest.current;
    if (query.length < SEARCH_MIN_LENGTH) return;
    const timer = setTimeout(() => {
      void searchPlaces(query).then((result) => {
        if (request !== latest.current) return;
        setAnswer({ query, search: result.ok ? { status: 'done', items: result.data.items } : { status: 'failed' } });
      });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  if (query.length < SEARCH_MIN_LENGTH) return IDLE;
  return answer?.query === query ? answer.search : LOADING;
}
