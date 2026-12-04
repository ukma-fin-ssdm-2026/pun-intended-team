// Written with the help of Claude
import { Controller, UseGuards } from '@nestjs/common';
import { PlacesService } from '../../../core/listings/services/places.service.ts';
import { Endpoint, Input, type RequestSchemas, type RouteInput } from '../../common/endpoint.ts';
import { PlaceLookupRateLimitGuard } from '../../common/place-lookup-rate-limit.guard.ts';
import { PlaceSearchRateLimitGuard } from '../../common/place-search-rate-limit.guard.ts';
import { Routes } from '../../common/routes.ts';
import { ErrorResponse } from '../../common/schemas/errors.ts';
import { PlaceDescription, PlaceSearchResults, ReversePlaceQuery, SearchPlacesQuery } from '../schemas/listings.ts';

const ReversePlaceRequest = { query: ReversePlaceQuery } satisfies RequestSchemas;
const SearchPlacesRequest = { query: SearchPlacesQuery } satisfies RequestSchemas;

@Controller()
export class PlacesController {
  constructor(private readonly placesService: PlacesService) {}

  @UseGuards(PlaceLookupRateLimitGuard)
  @Endpoint({
    method: 'get',
    path: Routes.places.reverse,
    operationId: 'reversePlace',
    summary: 'Name a point on the map',
    description:
      'Say what is at a point the place picker of a listing settles on: the place or the building, and its address. ' +
      'Answers come from OpenStreetMap (© OpenStreetMap contributors, ODbL), by default at most one request every ' +
      'two seconds for the whole server; recent points are answered from memory. Each account may ask 30 times a ' +
      'minute by default (`429 RATE_LIMITED` with `Retry-After` beyond that).',
    tags: ['Listings'],
    access: 'user',
    request: ReversePlaceRequest,
    responses: {
      200: { description: 'What is at the point', schema: PlaceDescription },
      404: { description: 'Nothing found at the point', schema: ErrorResponse },
      422: {
        description: '`PLACE_OUTSIDE_CITY`: the point is not in Kyiv; `details` names `lat`, `lng` or both',
        schema: ErrorResponse,
      },
      503: {
        description:
          '`PLACE_LOOKUP_UNAVAILABLE`: OpenStreetMap cannot be reached, or too many lookups are waiting for it; the ' +
          'user can name the place',
        schema: ErrorResponse,
      },
    },
  })
  async reversePlace(@Input() { query }: RouteInput<typeof ReversePlaceRequest>): Promise<PlaceDescription> {
    return this.placesService.describe(query);
  }

  @UseGuards(PlaceSearchRateLimitGuard)
  @Endpoint({
    method: 'get',
    path: Routes.places.search,
    operationId: 'searchPlaces',
    summary: 'Find a place for a listing by name or address',
    description:
      'Search the place picker of a listing: catalog venues whose name or address contains the text, then places and ' +
      'addresses in Kyiv from OpenStreetMap (© OpenStreetMap contributors, ODbL), 10 at most. OpenStreetMap is asked ' +
      'by default at most once every two seconds for the whole server, and the same text is answered from memory for ' +
      'an hour. Each account may search 30 times a minute by default, counted apart from `reversePlace` ' +
      '(`429 RATE_LIMITED` with `Retry-After` beyond that).',
    tags: ['Listings'],
    access: 'user',
    request: SearchPlacesRequest,
    responses: {
      200: { description: 'The matches, possibly none', schema: PlaceSearchResults },
      503: {
        description: '`PLACE_LOOKUP_UNAVAILABLE`: OpenStreetMap cannot be reached; the user can move the map instead',
        schema: ErrorResponse,
      },
    },
  })
  async searchPlaces(@Input() { query }: RouteInput<typeof SearchPlacesRequest>): Promise<PlaceSearchResults> {
    return { items: await this.placesService.search(query.q) };
  }
}
