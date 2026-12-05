// Written with the help of Claude
import type { Page, PageRequest } from '../../common/page.ts';
import type { Transaction } from '../../common/transaction.ts';
import type { Listing, ListingRecord } from '../types/listing.ts';

export abstract class ListingsRepository {
  abstract findActiveById(id: string): Promise<Listing | undefined>;

  /** Listings with these ids in any status. */
  abstract findByIds(ids: string[]): Promise<Listing[]>;

  /** The author's listings in any status. */
  abstract findByAuthor(authorId: string): Promise<Listing[]>;

  /** Active listings dated on or after the given Kyiv date, soonest first. */
  abstract findActive(fromDate: string, page: PageRequest): Promise<Page<Listing>>;

  abstract create(listing: ListingRecord): Promise<Listing>;

  abstract markRemoved(id: string): Promise<void>;

  /** Marks every active listing of the author as removed. */
  abstract markAllRemoved(authorId: string): Promise<void>;

  abstract setPhoto(id: string, imageId: string | null, tx?: Transaction): Promise<Listing>;
}
