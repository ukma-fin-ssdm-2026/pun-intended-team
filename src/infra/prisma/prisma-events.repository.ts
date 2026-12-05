// Written with the help of Claude
import { Injectable } from '@nestjs/common';
import { EventsRepository } from '../../core/catalog/repositories/events.repository.ts';
import type {
  Circle,
  Event,
  EventChanges,
  EventFilter,
  EventOverview,
  EventRecord,
  EventSearch,
  EventStatus,
} from '../../core/catalog/types/event.ts';
import { addDays, kyivEndOfDay } from '../../core/common/kyiv-time.ts';
import type { Page, PageRequest } from '../../core/common/page.ts';
import type { Transaction } from '../../core/common/transaction.ts';
import { eventInclude, type EventRow, toEvent } from './catalog-rows.ts';
import { PrismaService } from './prisma.service.ts';
import { clientOf } from './transaction-client.ts';

@Injectable()
export class PrismaEventsRepository implements EventsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, tx?: Transaction): Promise<Event | undefined> {
    const event = await clientOf(this.prisma, tx).event.findUnique({ where: { id }, include: eventInclude });
    return event ? toEvent(event) : undefined;
  }

  async findPublished(filter: EventFilter, { limit, offset }: PageRequest): Promise<Page<Event>> {
    const nearVenueIds = filter.near && (await this.venueIdsWithin(filter.near));
    const rows = await this.prisma.event.findMany({
      where: {
        status: 'published',
        categoryId: filter.categoryIds && { in: filter.categoryIds },
        venueId: filter.venueId,
        ...(filter.maxPrice !== undefined && { priceMin: { lte: filter.maxPrice } }),
        ...(nearVenueIds && { AND: { venueId: { in: nearVenueIds } } }),
        endsAt: { gt: endOfKyivDay(addDays(filter.from, -1)) },
        startsAt: { lte: endOfKyivDay(filter.to) },
      },
      include: eventInclude,
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      skip: offset,
      take: limit + 1,
    });
    return {
      items: rows.slice(0, limit).map(toEvent),
      page: { limit, offset, hasMore: rows.length > limit },
    };
  }

  /** Great-circle distance on a sphere of the Earth's mean radius: within 0.5% of the true one, enough for a radius. */
  private async venueIdsWithin({ lat, lng, radiusKm }: Circle): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM venues
      WHERE 2 * ${EARTH_RADIUS_KM}::float8 * asin(least(1, sqrt(
        power(sin(radians(latitude::float8 - ${lat}::float8) / 2), 2) +
        cos(radians(${lat}::float8)) * cos(radians(latitude::float8)) *
        power(sin(radians(longitude::float8 - ${lng}::float8) / 2), 2)
      ))) <= ${radiusKm}::float8`;
    return rows.map(({ id }) => id);
  }

  async findPublishedIdsByOrganization(organizationId: string, endingAfter: Date): Promise<string[]> {
    const rows = await this.prisma.event.findMany({
      where: { organizationId, status: 'published', endsAt: { gt: endingAfter } },
      select: { id: true },
    });
    return rows.map(({ id }) => id);
  }

  async findByOrganization(
    organizationId: string,
    endingAfter: Date,
    { limit, offset }: PageRequest,
    status?: EventStatus,
  ): Promise<Page<Event>> {
    const rows = await this.prisma.event.findMany({
      where: { organizationId, status, endsAt: { gt: endingAfter } },
      include: eventInclude,
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      skip: offset,
      take: limit + 1,
    });
    return {
      items: rows.slice(0, limit).map(toEvent),
      page: { limit, offset, hasMore: rows.length > limit },
    };
  }

  async search(
    { period, search, source, status, organizationId, venueId, categoryId }: EventSearch,
    now: Date,
    { limit, offset }: PageRequest,
  ): Promise<Page<EventOverview>> {
    const order = period === 'upcoming' ? 'asc' : 'desc';
    const rows = await this.prisma.event.findMany({
      where: {
        source,
        status,
        organizationId,
        venueId,
        categoryId,
        title: search ? { contains: search, mode: 'insensitive' } : undefined,
        endsAt: period === 'upcoming' ? { gt: now } : { lte: now },
      },
      include: eventInclude,
      orderBy: [{ startsAt: order }, { id: 'asc' }],
      skip: offset,
      take: limit + 1,
    });
    return {
      items: rows.slice(0, limit).map(toEventOverview),
      page: { limit, offset, hasMore: rows.length > limit },
    };
  }

  async findOverview(id: string): Promise<EventOverview | undefined> {
    const row = await this.prisma.event.findUnique({ where: { id }, include: eventInclude });
    return row ? toEventOverview(row) : undefined;
  }

  async countPublishedEndingAfter(instant: Date): Promise<number> {
    return this.prisma.event.count({ where: { status: 'published', endsAt: { gt: instant } } });
  }

  async create({ startsAt, endsAt, ...record }: EventRecord): Promise<Event> {
    const event = await this.prisma.event.create({
      data: { ...record, startsAt: new Date(startsAt), endsAt: new Date(endsAt) },
      include: eventInclude,
    });
    return toEvent(event);
  }

  async update(
    id: string,
    { startsAt, endsAt, ...changes }: EventChanges & { status?: EventStatus },
    tx?: Transaction,
  ): Promise<Event> {
    const event = await clientOf(this.prisma, tx).event.update({
      where: { id },
      data: {
        ...changes,
        startsAt: startsAt === undefined ? undefined : new Date(startsAt),
        endsAt: endsAt === undefined ? undefined : new Date(endsAt),
      },
      include: eventInclude,
    });
    return toEvent(event);
  }

  async setPhoto(id: string, photoId: string | null, tx?: Transaction): Promise<Event> {
    return toEvent(
      await clientOf(this.prisma, tx).event.update({ where: { id }, data: { photoId }, include: eventInclude }),
    );
  }

  async save(accountId: string, eventId: string): Promise<void> {
    await this.prisma.savedEvent.createMany({
      data: [{ accountId, eventId }],
      skipDuplicates: true,
    });
  }

  async unsave(accountId: string, eventId: string): Promise<void> {
    await this.prisma.savedEvent.deleteMany({ where: { accountId, eventId } });
  }

  async findSaved(accountId: string, { limit, offset }: PageRequest): Promise<Page<Event>> {
    const rows = await this.prisma.savedEvent.findMany({
      where: { accountId },
      include: { event: { include: eventInclude } },
      orderBy: [{ createdAt: 'desc' }, { eventId: 'asc' }],
      skip: offset,
      take: limit + 1,
    });
    return {
      items: rows.slice(0, limit).map(({ event }) => toEvent(event)),
      page: { limit, offset, hasMore: rows.length > limit },
    };
  }
}

const EARTH_RADIUS_KM = 6371;

function toEventOverview(row: EventRow): EventOverview {
  const { organization } = row;
  return {
    ...toEvent(row),
    organization: organization && { accountId: organization.accountId, name: organization.name },
  };
}

/** The last millisecond of a Kyiv calendar date; noon UTC always falls on the same Kyiv date. */
function endOfKyivDay(date: string): Date {
  return kyivEndOfDay(`${date}T12:00:00Z`);
}
