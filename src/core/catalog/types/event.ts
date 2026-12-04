// Written with the help of Claude
import type { ImageRef, WholeImageRef } from '../../images/types/image.ts';
import type { Category } from './category.ts';
import type { OrganizationName } from './organization.ts';
import type { Venue } from './venue.ts';

export type EventSource = 'organization' | 'import';

export type EventStatus = 'published' | 'cancelled';

export interface Event {
  id: string;
  title: string;
  description: string;
  category: Pick<Category, 'id' | 'name'>;
  venue: Venue;
  startsAt: string;
  endsAt: string;
  /**
   * False for an imported event whose provider gives no time of day, such as an exhibition run without opening hours:
   * `startsAt` is then a default opening time that only orders the event and its sessions. Always true for an
   * organization's event.
   */
  startTimeKnown: boolean;
  /**
   * False for an imported event whose provider gives no end: `endsAt` is then the end of its start day in
   * Europe/Kyiv. Always true for an organization's event.
   */
  endTimeKnown: boolean;
  /** The lowest ticket price in whole hryvnias; null when unknown, 0 when the event is free or starts from free. */
  priceMin: number | null;
  /** The highest price of a range in whole hryvnias; null for one price, a free event or an unknown price. */
  priceMax: number | null;
  /** Set on imported events: the provider's image, linked, never copied. */
  imageUrl: string | null;
  /** The cover an organization uploaded for its event; null for imported events. */
  photoId: string | null;
  /** Set on imported events: the event's page at the provider, for attribution and tickets. */
  sourceUrl: string | null;
  source: EventSource;
  status: EventStatus;
  organizationId: string | null;
  /** The organization that published it, while it is verified; null for imported events. */
  organizer: EventOrganizer | null;
}

/** A verified organization as its events show it. */
export interface EventOrganizer {
  /** The organization's account id. */
  id: string;
  name: string;
  logoId: string | null;
}

/** A circle on the map: the point the user is at and how far they will go, in kilometres. */
export interface Circle {
  lat: number;
  lng: number;
  radiusKm: number;
}

export interface EventFilter {
  /** Events of any of these categories. */
  categoryIds?: string[];
  venueId?: string;
  /** Events whose venue is inside the circle. */
  near?: Circle;
  /** Events whose lowest price is at most this many hryvnias; events with an unknown price are left out. */
  maxPrice?: number;
  from: string;
  to: string;
}

export type EventQuery = Partial<EventFilter>;

/** An event as the API returns it: with its cover's size and crop, and its organizer's logo. */
export type WithPhoto<T extends Event> = Omit<T, 'organizer'> & {
  photo: WholeImageRef | null;
  organizer: (Omit<EventOrganizer, 'logoId'> & { logo: ImageRef | null }) | null;
};

/** An event as the admin panel shows it, in any status, with the organization that added it. */
export interface EventOverview extends Event {
  organization: OrganizationName | null;
}

/**
 * Which events the admin panel lists; `search` matches part of the title, in any case. `upcoming`: not ended yet,
 * soonest first; `past`: ended, latest first.
 */
export interface EventSearch {
  period: 'upcoming' | 'past';
  search?: string;
  source?: EventSource;
  status?: EventStatus;
  organizationId?: string;
  venueId?: string;
  categoryId?: string;
}

export interface NewEvent {
  title: string;
  description: string;
  categoryId: string;
  venueId: string;
  startsAt: string;
  endsAt: string;
  /** Null when the price is unknown. */
  priceMin: number | null;
  /** Null for one price or a free event; never set without `priceMin` nor below it. */
  priceMax: number | null;
}

export type EventChanges = Partial<NewEvent>;

export type EventRecord = NewEvent & Pick<Event, 'source' | 'status' | 'organizationId'>;
