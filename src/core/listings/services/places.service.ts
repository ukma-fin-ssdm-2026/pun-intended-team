// Written with the help of Claude
import { Injectable, Logger } from '@nestjs/common';
import { VenuesService } from '../../catalog/services/venues.service.ts';
import { DomainError } from '../../common/domain-error.ts';
import { PlaceLookup } from '../adapters/place-lookup.ts';
import type { ListingPlace, PlaceDescription, PlaceSuggestion, Point } from '../types/place.ts';
import { requireCoordinatesInKyiv } from './place-area.ts';

/** Points closer than about a metre are one point: 5 decimal places of a degree. */
const PRECISION = 5;
const CACHE_SIZE = 1000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
/** A search is shorter than this and asks nothing. */
export const SEARCH_MIN_LENGTH = 2;
/** Catalog venues first, at most this many; then places from the map, all together at most SEARCH_LIMIT. */
const SEARCH_VENUES = 5;
const SEARCH_LIMIT = 10;
/** Typed text changes quickly and the map's places change slowly: searches are kept an hour. */
const SEARCH_CACHE_TTL_MS = 60 * 60 * 1000;
/**
 * Lookups of different points that may wait for the lookup service at once. It answers one request every two seconds,
 * so the last of them waits about ten seconds; one more is refused at once rather than queued behind them.
 */
export const MAX_WAITING_LOOKUPS = 5;

/**
 * What is at a point of the place picker (Д2.1). The lookup service allows about one request a second, so recent
 * points are answered from memory, the ones where nothing was found too, and callers asking for the same point at once
 * share one lookup.
 */
@Injectable()
export class PlacesService {
  private readonly logger = new Logger(PlacesService.name);
  private readonly cache = new Map<string, { found: PlaceDescription | undefined; at: number }>();
  private readonly searches = new Map<string, { found: ListingPlace[]; at: number }>();
  private readonly waiting = new Map<string, Promise<PlaceDescription | undefined>>();

  constructor(
    private readonly placeLookup: PlaceLookup,
    private readonly venuesService: VenuesService,
  ) {}

  /**
   * What the place picker's search offers for the text: catalog venues whose name or address matches, then places and
   * addresses in Kyiv from the map, without a map place that repeats a venue's name. A text shorter than two characters
   * finds nothing. PLACE_LOOKUP_UNAVAILABLE when the map's search cannot be reached.
   */
  async search(text: string, now = Date.now()): Promise<PlaceSuggestion[]> {
    const query = text.trim().replace(/\s+/g, ' ');
    if (query.length < SEARCH_MIN_LENGTH) {
      return [];
    }
    const venues = (await this.venuesService.search({ search: query }, { limit: SEARCH_VENUES, offset: 0 })).items;
    const fromMap = await this.searchMap(query, now);
    const venueNames = new Set(venues.map((venue) => venue.name.toLocaleLowerCase('uk')));
    return [
      ...venues.map(({ id, name, address, location }) => ({ name, address, location, venueId: id })),
      ...fromMap
        .filter((place) => !venueNames.has(place.name.toLocaleLowerCase('uk')))
        .map((place) => ({ ...place, venueId: null })),
    ].slice(0, SEARCH_LIMIT);
  }

  private async searchMap(query: string, now: number): Promise<ListingPlace[]> {
    const key = query.toLocaleLowerCase('uk');
    const cached = this.searches.get(key);
    if (cached && now - cached.at < SEARCH_CACHE_TTL_MS) {
      return cached.found;
    }
    let found: ListingPlace[];
    try {
      found = await this.placeLookup.search(query);
    } catch (error) {
      this.logger.warn(`Place search failed: ${error instanceof Error ? error.message : String(error)}`);
      throw new DomainError('PLACE_LOOKUP_UNAVAILABLE', 'The place lookup is unavailable; try again later');
    }
    remember(this.searches, key, { found, at: now });
    return found;
  }

  /**
   * NOT_FOUND when nothing is there; PLACE_LOOKUP_UNAVAILABLE when the lookup service cannot be reached, or when
   * MAX_WAITING_LOOKUPS other points are already waiting for it.
   */
  async describe(point: Point, now = Date.now()): Promise<PlaceDescription> {
    requireCoordinatesInKyiv(point);
    const rounded = { lat: round(point.lat), lng: round(point.lng) };
    const key = `${rounded.lat},${rounded.lng}`;
    const cached = this.cache.get(key);
    const found = cached && now - cached.at < CACHE_TTL_MS ? cached.found : await this.lookUp(key, rounded, now);
    if (!found) {
      throw new DomainError('NOT_FOUND', 'Nothing found at this point');
    }
    return found;
  }

  private async lookUp(key: string, point: Point, now: number): Promise<PlaceDescription | undefined> {
    let lookup = this.waiting.get(key);
    if (!lookup) {
      if (this.waiting.size >= MAX_WAITING_LOOKUPS) {
        this.logger.warn(`Place lookup refused: ${this.waiting.size} lookups are waiting`);
        throw unavailable();
      }
      lookup = this.placeLookup.describe(point).then(
        (found) => {
          this.remember(key, found, now);
          return found;
        },
        (error: unknown) => {
          this.logger.warn(`Place lookup failed: ${error instanceof Error ? error.message : String(error)}`);
          throw unavailable();
        },
      );
      const settled = lookup.finally(() => this.waiting.delete(key));
      // The callers handle a failure; the bookkeeping copy must not be reported as unhandled.
      settled.catch(() => undefined);
      this.waiting.set(key, lookup);
    }
    return lookup;
  }

  private remember(key: string, found: PlaceDescription | undefined, at: number): void {
    remember(this.cache, key, { found, at });
  }
}

/** Keeps at most CACHE_SIZE entries; a Map keeps insertion order, so the first key is the oldest. */
function remember<T>(cache: Map<string, T>, key: string, value: T): void {
  cache.delete(key);
  cache.set(key, value);
  if (cache.size > CACHE_SIZE) {
    const [oldest] = cache.keys();
    if (oldest !== undefined) {
      cache.delete(oldest);
    }
  }
}

function unavailable(): DomainError {
  return new DomainError('PLACE_LOOKUP_UNAVAILABLE', 'The place lookup is unavailable; try again later');
}

function round(degrees: number): number {
  return Number(degrees.toFixed(PRECISION));
}
