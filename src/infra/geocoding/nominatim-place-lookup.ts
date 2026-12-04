// Written with the help of Claude
import { z } from 'zod';
import { inKyiv, KYIV_AREA } from '../../core/common/kyiv-area.ts';
import { PlaceLookup } from '../../core/listings/adapters/place-lookup.ts';
import type { ListingPlace, PlaceDescription, Point } from '../../core/listings/types/place.ts';
import type { HttpClient } from '../providers/http-client.ts';
import { NOMINATIM_BASE_URL } from './nominatim-geocoder.ts';

const ReverseResult = z.union([
  z.object({ error: z.string() }),
  z.object({
    name: z.string().nullish(),
    address: z.record(z.string(), z.string()).default({}),
  }),
]);

const SearchResults = z.array(
  z.object({
    lat: z.coerce.number(),
    lon: z.coerce.number(),
    name: z.string().nullish(),
    address: z.record(z.string(), z.string()).default({}),
  }),
);

/** At most this many places from one search. */
const SEARCH_LIMIT = 8;

/**
 * OpenStreetMap's Nominatim `/reverse` and `/search` behind the PlaceLookup port, with the import geocoder's base URL and
 * User-Agent. Its usage policy allows at most one request per second: the client queues requests one per interval.
 * The data is © OpenStreetMap contributors, under the ODbL.
 */
export class NominatimPlaceLookup extends PlaceLookup {
  constructor(
    private readonly http: HttpClient,
    private readonly baseUrl: string = NOMINATIM_BASE_URL,
  ) {
    super();
  }

  async describe({ lat, lng }: Point): Promise<PlaceDescription | undefined> {
    const url = new URL('/reverse', this.baseUrl);
    // Zoom 18: a building or a place in it, not the street or the district.
    url.search = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: 'jsonv2',
      zoom: '18',
      addressdetails: '1',
    }).toString();
    const response = await this.http.get(url.href, { 'accept-language': 'uk' });
    if (response.status !== 200) {
      throw new Error(`Nominatim answered ${response.status}`);
    }
    const result = ReverseResult.parse(JSON.parse(response.text));
    return 'error' in result ? undefined : describePlace(result.name ?? '', result.address);
  }

  async search(text: string): Promise<ListingPlace[]> {
    const url = new URL('/search', this.baseUrl);
    // Only inside Kyiv's box: `bounded` makes the viewbox a filter, not a preference.
    url.search = new URLSearchParams({
      q: text,
      format: 'jsonv2',
      addressdetails: '1',
      limit: String(SEARCH_LIMIT),
      countrycodes: 'ua',
      viewbox: [KYIV_AREA.west, KYIV_AREA.north, KYIV_AREA.east, KYIV_AREA.south].join(','),
      bounded: '1',
    }).toString();
    const response = await this.http.get(url.href, { 'accept-language': 'uk' });
    if (response.status !== 200) {
      throw new Error(`Nominatim answered ${response.status}`);
    }
    const places: ListingPlace[] = [];
    for (const { lat, lon, name, address } of SearchResults.parse(JSON.parse(response.text))) {
      const location = { lat, lng: lon };
      const described = describePlace(name ?? '', address);
      if (!described || !inKyiv(location)) continue;
      // Nominatim may return a building and its entrance as two results with the same name and address.
      if (places.some((place) => place.name === described.name && place.address === described.address)) continue;
      places.push({ ...described, location });
    }
    return places;
  }
}

/** The place's own name, else the street and the house; the address is the street, the house and the district. */
export function describePlace(name: string, address: Record<string, string>): PlaceDescription | undefined {
  const street = address.road ?? address.pedestrian ?? address.square ?? address.footway;
  const streetAndHouse = [street, address.house_number].filter(Boolean).join(', ');
  const district = address.city_district ?? address.borough ?? address.suburb;
  const title = name.trim() || streetAndHouse;
  if (!title) {
    return undefined;
  }
  return { name: title, address: [streetAndHouse, district].filter(Boolean).join(', ') };
}
