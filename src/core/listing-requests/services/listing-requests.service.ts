// Written with the help of Claude
import { Injectable } from '@nestjs/common';
import { DomainError } from '../../common/domain-error.ts';
import { kyivDate } from '../../common/kyiv-time.ts';
import type { Page, PageRequest } from '../../common/page.ts';
import type { Transaction } from '../../common/transaction.ts';
import { TransactionRunner } from '../../common/transaction-runner.ts';
import { ListingsService } from '../../listings/services/listings.service.ts';
import type { Listing, ListingDetails } from '../../listings/types/listing.ts';
import { ModerationService } from '../../moderation/services/moderation.service.ts';
import type { MatchingExclusions } from '../../moderation/types/report.ts';
import { NotificationsService } from '../../notifications/services/notifications.service.ts';
import { ProfilesService } from '../../profiles/services/profiles.service.ts';
import type { Contacts, PublicProfile } from '../../profiles/types/profile.ts';
import { ListingRequestsRepository } from '../repositories/listing-requests.repository.ts';
import type {
  ListingRequest,
  ListingRequestPerson,
  ListingRequestView,
  ListingWithMyRequest,
} from '../types/listing-request.ts';

/**
 * "Хочу піти" on a listing: a user asks its author to go together, and the author accepts or declines. A requester and
 * an author where one reported the other, or one is banned, never see each other here, as in matching (FR-020): the
 * request is reported missing, so nobody learns of the report or the ban.
 */
@Injectable()
export class ListingRequestsService {
  constructor(
    private readonly requestsRepository: ListingRequestsRepository,
    private readonly listingsService: ListingsService,
    private readonly moderationService: ModerationService,
    private readonly profilesService: ProfilesService,
    private readonly notificationsService: NotificationsService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * Asks to join someone else's active listing, once. A listing whose date has passed is missing, as the feed hides it,
   * and so is one whose author is excluded with the requester. The requester needs a complete profile, as for matching,
   * so the author sees who asks and gets a way to reach them on accepting. The author gets a `listing_request`
   * notification in the same transaction (notifications.md, rule 1).
   */
  async create(requesterId: string, listingId: string): Promise<ListingRequestView> {
    const listing = await this.listingsService.findActive(listingId);
    if (!listing || listing.date < kyivDate()) {
      throw new DomainError('NOT_FOUND', 'Listing not found');
    }
    if (listing.authorId === requesterId) {
      throw new DomainError('CANNOT_REQUEST_OWN_LISTING', 'The listing is the caller’s own');
    }
    if (await this.excluded(requesterId, listing.authorId)) {
      throw new DomainError('NOT_FOUND', 'Listing not found');
    }
    if (!(await this.profilesService.isComplete(requesterId))) {
      throw new DomainError('PROFILE_INCOMPLETE', 'Complete the profile before asking to join a listing');
    }
    if (await this.requestsRepository.findByListingAndRequester(listingId, requesterId)) {
      throw new DomainError('ALREADY_REQUESTED', 'The user has already asked to join this listing');
    }
    const displayName = await this.displayNameOf(requesterId);
    const request = await this.transactions.run(async (tx) => {
      const created = await this.requestsRepository.create(listingId, requesterId, tx);
      await this.notificationsService.notify(
        listing.authorId,
        'listing_request',
        { listingRequestId: created.id, listingId, displayName },
        `listing_request:${created.id}`,
        tx,
      );
      return created;
    });
    return this.view(requesterId, request, listing);
  }

  /**
   * Requests on the caller's listings, pending first, newest first. A request from someone excluded with the author is
   * left out after paging, so a page can hold fewer than `limit` items while `hasMore` is still true.
   */
  async listIncoming(authorId: string, page: PageRequest): Promise<Page<ListingRequestView>> {
    const listings = await this.listingsService.findByAuthor(authorId);
    const removed = listings.filter((listing) => listing.status === 'removed');
    const result = await this.requestsRepository.findOnListings(
      listings.map((listing) => listing.id),
      removed.map((listing) => listing.id),
      page,
    );
    const exclusions = await this.moderationService.exclusionsFor([
      authorId,
      ...result.items.map((request) => request.requesterId),
    ]);
    const byId = new Map(listings.map((listing) => [listing.id, listing]));
    const items = await this.viewsOf(
      authorId,
      result.items.flatMap((request) => {
        const listing = byId.get(request.listingId);
        return listing && !isExcluded(exclusions, request.requesterId, authorId) ? [{ request, listing }] : [];
      }),
    );
    return { ...result, items };
  }

  async getOwn(userId: string, id: string): Promise<ListingRequestView> {
    const { request, listing } = await this.requireVisible(userId, id);
    return this.view(userId, request, listing);
  }

  /**
   * The requester gets a `listing_request_accepted` notification in the same transaction. The pair is checked again in
   * that transaction, just before the request changes.
   */
  async accept(authorId: string, id: string): Promise<ListingRequestView> {
    return this.decide(authorId, id, 'accepted');
  }

  /** Declining tells the requester nothing; their post card keeps showing the request as sent. */
  async decline(authorId: string, id: string): Promise<ListingRequestView> {
    return this.decide(authorId, id, 'declined');
  }

  /**
   * The other side's contacts, only once the author has accepted; before that, after a decline, and for a pair
   * excluded since, the request is reported missing, as a match that is not mutual is (SEC-001). They wait for the
   * safety notice (SAFE-002).
   */
  async getContacts(userId: string, id: string): Promise<Contacts> {
    const { request, listing } = await this.requireVisible(userId, id);
    if (request.status !== 'accepted') {
      throw new DomainError('NOT_FOUND', 'Listing request not found');
    }
    const otherId = userId === listing.authorId ? request.requesterId : listing.authorId;
    return this.profilesService.revealContacts(userId, otherId);
  }

  /** Adds the viewer's own request on each listing: what the feed and a listing's page show on its card. */
  async addMyRequests<T extends ListingDetails>(viewerId: string, listings: T[]): Promise<ListingWithMyRequest<T>[]> {
    const others = listings.filter((listing) => listing.authorId !== viewerId).map((listing) => listing.id);
    const own = await this.requestsRepository.findOwn(viewerId, others);
    return listings.map((listing) => {
      const request = own.get(listing.id);
      return { ...listing, myRequest: request ? { id: request.id, status: request.status } : null };
    });
  }

  /** As addMyRequests, for one listing. */
  async addMyRequest<T extends ListingDetails>(viewerId: string, listing: T): Promise<ListingWithMyRequest<T>> {
    const [withRequest] = await this.addMyRequests(viewerId, [listing]);
    if (!withRequest) {
      throw new Error('addMyRequests lost a listing');
    }
    return withRequest;
  }

  private async decide(authorId: string, id: string, status: 'accepted' | 'declined'): Promise<ListingRequestView> {
    const { request, listing } = await this.requireVisible(authorId, id);
    if (listing.authorId !== authorId) {
      throw new DomainError('NOT_FOUND', 'Listing request not found');
    }
    if (request.status !== 'pending') {
      throw new DomainError('CONFLICT', 'The request has already been answered');
    }
    const displayName = status === 'accepted' ? await this.displayNameOf(authorId) : undefined;
    const decided = await this.transactions.run(async (tx) => {
      if (status === 'accepted' && (await this.excluded(request.requesterId, authorId, tx))) {
        throw new DomainError('NOT_FOUND', 'Listing request not found');
      }
      const changed = await this.requestsRepository.decide(id, status, new Date(), tx);
      if (!changed) {
        throw new DomainError('CONFLICT', 'The request has already been answered');
      }
      if (displayName !== undefined) {
        await this.notificationsService.notify(
          changed.requesterId,
          'listing_request_accepted',
          { listingRequestId: id, listingId: listing.id, displayName },
          `listing_request_accepted:${id}`,
          tx,
        );
      }
      return changed;
    });
    return this.view(authorId, decided, listing);
  }

  private async displayNameOf(accountId: string): Promise<string> {
    const summary = (await this.profilesService.getSummaries([accountId])).get(accountId);
    if (!summary) {
      throw new Error(`No profile for ${accountId}`);
    }
    return summary.displayName;
  }

  /** One of the two reported the other, whatever came of the report, or one of them is banned. */
  private async excluded(requesterId: string, authorId: string, tx?: Transaction): Promise<boolean> {
    return isExcluded(await this.moderationService.exclusionsFor([requesterId, authorId], tx), requesterId, authorId);
  }

  /**
   * A request its author or requester may see. Anyone else gets NOT_FOUND, and so does everyone for a pending request
   * on a removed listing, which nobody can decide any more, and for a request whose two sides are excluded.
   */
  private async requireVisible(userId: string, id: string): Promise<{ request: ListingRequest; listing: Listing }> {
    const request = await this.requestsRepository.findById(id);
    const [listing] = request ? await this.listingsService.findByIds([request.listingId]) : [];
    if (
      !request ||
      !listing ||
      (userId !== request.requesterId && userId !== listing.authorId) ||
      (request.status === 'pending' && listing.status === 'removed') ||
      (await this.excluded(request.requesterId, listing.authorId))
    ) {
      throw new DomainError('NOT_FOUND', 'Listing request not found');
    }
    return { request, listing };
  }

  private async view(userId: string, request: ListingRequest, listing: Listing): Promise<ListingRequestView> {
    const [view] = await this.viewsOf(userId, [{ request, listing }]);
    if (!view) {
      throw new Error('A listing request refers to a missing profile');
    }
    return view;
  }

  /** A request whose requester or author has no profile is left out: a data bug, not something to show. */
  private async viewsOf(
    userId: string,
    pairs: { request: ListingRequest; listing: Listing }[],
  ): Promise<ListingRequestView[]> {
    const profiles = await this.profilesService.getPublicProfiles(
      pairs.flatMap(({ request, listing }) => [request.requesterId, listing.authorId]),
    );
    return pairs.flatMap(({ request, listing }) => {
      const requester = profiles.get(request.requesterId);
      const author = profiles.get(listing.authorId);
      if (!requester || !author) {
        return [];
      }
      return [
        {
          id: request.id,
          status: request.status,
          role: userId === listing.authorId ? ('author' as const) : ('requester' as const),
          createdAt: request.createdAt,
          decidedAt: request.decidedAt,
          listing: {
            id: listing.id,
            title: listing.title,
            date: listing.date,
            place: listing.place,
            eventId: listing.eventId,
          },
          requester: personOf(requester),
          author: personOf(author),
        },
      ];
    });
  }
}

function isExcluded({ reported, banned }: MatchingExclusions, requesterId: string, authorId: string): boolean {
  return (
    banned.includes(requesterId) ||
    banned.includes(authorId) ||
    reported.some(([a, b]) => (a === requesterId && b === authorId) || (a === authorId && b === requesterId))
  );
}

function personOf({ accountId: _accountId, ...person }: PublicProfile): ListingRequestPerson {
  return person;
}
