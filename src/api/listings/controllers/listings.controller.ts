// Written with the help of Claude
import { Controller } from '@nestjs/common';
import type { AccountCaller } from '../../../core/identity/types/caller.ts';
import { ListingRequestsService } from '../../../core/listing-requests/services/listing-requests.service.ts';
import { ListingsService } from '../../../core/listings/services/listings.service.ts';
import { CurrentAccount } from '../../common/auth.ts';
import { Endpoint, Input, type RequestSchemas, type RouteInput } from '../../common/endpoint.ts';
import { Routes } from '../../common/routes.ts';
import { ErrorResponse } from '../../common/schemas/errors.ts';
import { CropQuery, ImageFileBody, INVALID_IMAGE, UPLOAD_NOTE, toCrop } from '../../images/schemas/images.ts';
import {
  CreateListingBody,
  ListListingsQuery,
  Listing,
  ListingIdParams,
  ListingLikes,
  ListingsPage,
} from '../schemas/listings.ts';

const ListListingsRequest = { query: ListListingsQuery } satisfies RequestSchemas;
const GetListingRequest = { params: ListingIdParams } satisfies RequestSchemas;
const CreateListingRequest = { body: CreateListingBody } satisfies RequestSchemas;
const DeleteListingRequest = { params: ListingIdParams } satisfies RequestSchemas;
const UploadListingPhotoRequest = {
  params: ListingIdParams,
  query: CropQuery,
  file: ImageFileBody,
} satisfies RequestSchemas;
const DeleteListingPhotoRequest = { params: ListingIdParams } satisfies RequestSchemas;
const LikeListingRequest = { params: ListingIdParams } satisfies RequestSchemas;
const UnlikeListingRequest = { params: ListingIdParams } satisfies RequestSchemas;

const NOT_OWN_LISTING = {
  description: 'No active listing with this id, or it is not the caller’s own',
  schema: ErrorResponse,
};

@Controller()
export class ListingsController {
  constructor(
    private readonly listingsService: ListingsService,
    private readonly requestsService: ListingRequestsService,
  ) {}

  @Endpoint({
    method: 'get',
    path: Routes.listings.list,
    operationId: 'listListings',
    summary: 'Browse listings',
    description: 'Browse listings: active "looking for company" posts from today on, soonest first.',
    tags: ['Listings'],
    access: 'user',
    request: ListListingsRequest,
    responses: {
      200: { description: 'A page of listings', schema: ListingsPage },
    },
  })
  async listListings(
    @Input() { query }: RouteInput<typeof ListListingsRequest>,
    @CurrentAccount() account: AccountCaller,
  ): Promise<ListingsPage> {
    const page = await this.listingsService.list(account.accountId, query);
    return { ...page, items: await this.requestsService.addMyRequests(account.accountId, page.items) };
  }

  @Endpoint({
    method: 'get',
    path: Routes.listings.byId,
    operationId: 'getListing',
    summary: 'Get a listing',
    description: 'Get one active listing with its author and category.',
    tags: ['Listings'],
    access: 'user',
    request: GetListingRequest,
    responses: {
      200: { description: 'The listing', schema: Listing },
      404: { description: 'No active listing with this id', schema: ErrorResponse },
    },
  })
  async getListing(
    @Input() { params }: RouteInput<typeof GetListingRequest>,
    @CurrentAccount() account: AccountCaller,
  ): Promise<Listing> {
    return this.requestsService.addMyRequest(
      account.accountId,
      await this.listingsService.getById(account.accountId, params.id),
    );
  }

  @Endpoint({
    method: 'post',
    path: Routes.listings.list,
    operationId: 'createListing',
    summary: 'Post a listing',
    tags: ['Listings'],
    access: 'user',
    request: CreateListingRequest,
    responses: {
      201: { description: 'The posted listing', schema: Listing },
      422: {
        description:
          '`REFERENCE_NOT_FOUND`: no such active category or event. `EVENT_CANCELLED`: the event is cancelled. ' +
          '`LISTING_DATE_IN_PAST`: the date is before today. `PLACE_OUTSIDE_CITY`: the place is not in Kyiv.',
        schema: ErrorResponse,
      },
    },
    location: Routes.listings.byId,
  })
  async createListing(
    @Input() { body }: RouteInput<typeof CreateListingRequest>,
    @CurrentAccount() account: AccountCaller,
  ): Promise<Listing> {
    return this.requestsService.addMyRequest(
      account.accountId,
      await this.listingsService.create(account.accountId, body),
    );
  }

  @Endpoint({
    method: 'delete',
    path: Routes.listings.byId,
    operationId: 'deleteListing',
    summary: 'Remove your listing',
    tags: ['Listings'],
    access: 'user',
    request: DeleteListingRequest,
    responses: {
      204: { description: 'The listing was removed' },
      404: NOT_OWN_LISTING,
    },
  })
  async deleteListing(
    @Input() { params }: RouteInput<typeof DeleteListingRequest>,
    @CurrentAccount() account: AccountCaller,
  ): Promise<void> {
    await this.listingsService.remove(account.accountId, params.id);
  }

  @Endpoint({
    method: 'put',
    path: Routes.listings.photo,
    operationId: 'uploadListingPhoto',
    summary: 'Add a photo to your listing',
    description: `Set or replace the photo of the caller’s own listing, cut to 2:1 and stored at up to 1200 × 600. ${UPLOAD_NOTE}`,
    tags: ['Listings'],
    access: 'user',
    request: UploadListingPhotoRequest,
    responses: {
      200: { description: 'The updated listing', schema: Listing },
      404: NOT_OWN_LISTING,
      422: INVALID_IMAGE,
    },
    mcp: false,
  })
  async uploadListingPhoto(
    @Input() { params, query, file }: RouteInput<typeof UploadListingPhotoRequest>,
    @CurrentAccount() account: AccountCaller,
  ): Promise<Listing> {
    return this.requestsService.addMyRequest(
      account.accountId,
      await this.listingsService.setPhoto(account.accountId, params.id, { ...file, crop: toCrop(query) }),
    );
  }

  @Endpoint({
    method: 'delete',
    path: Routes.listings.photo,
    operationId: 'deleteListingPhoto',
    summary: 'Remove the photo of your listing',
    description: 'Remove the photo of the caller’s own listing. Without a photo, nothing changes.',
    tags: ['Listings'],
    access: 'user',
    request: DeleteListingPhotoRequest,
    responses: {
      200: { description: 'The updated listing', schema: Listing },
      404: NOT_OWN_LISTING,
    },
  })
  async deleteListingPhoto(
    @Input() { params }: RouteInput<typeof DeleteListingPhotoRequest>,
    @CurrentAccount() account: AccountCaller,
  ): Promise<Listing> {
    return this.requestsService.addMyRequest(
      account.accountId,
      await this.listingsService.removePhoto(account.accountId, params.id),
    );
  }

  @Endpoint({
    method: 'put',
    path: Routes.listings.like,
    operationId: 'likeListing',
    summary: 'Like a listing',
    description:
      'Like an active listing, the caller’s own too. Liking it again changes nothing. Returns the like count and ' +
      'whether the caller likes it.',
    tags: ['Listings'],
    access: 'user',
    request: LikeListingRequest,
    responses: {
      200: { description: 'The likes of the listing', schema: ListingLikes },
      404: { description: 'No active listing with this id', schema: ErrorResponse },
    },
  })
  async likeListing(
    @Input() { params }: RouteInput<typeof LikeListingRequest>,
    @CurrentAccount() account: AccountCaller,
  ): Promise<ListingLikes> {
    return this.listingsService.like(account.accountId, params.id);
  }

  @Endpoint({
    method: 'delete',
    path: Routes.listings.like,
    operationId: 'unlikeListing',
    summary: 'Take back a like',
    description:
      'Take back the caller’s like of an active listing. Without a like, nothing changes. Returns the like count and ' +
      'whether the caller likes it.',
    tags: ['Listings'],
    access: 'user',
    request: UnlikeListingRequest,
    responses: {
      200: { description: 'The likes of the listing', schema: ListingLikes },
      404: { description: 'No active listing with this id', schema: ErrorResponse },
    },
  })
  async unlikeListing(
    @Input() { params }: RouteInput<typeof UnlikeListingRequest>,
    @CurrentAccount() account: AccountCaller,
  ): Promise<ListingLikes> {
    return this.listingsService.unlike(account.accountId, params.id);
  }
}
