// Written with the help of Claude
import { Injectable } from '@nestjs/common';
import { DomainError } from '../../core/common/domain-error.ts';
import type { Transaction } from '../../core/common/transaction.ts';
import { ApplicationsRepository } from '../../core/matching/repositories/applications.repository.ts';
import type { Application, ApplicationRecord, ApplicationStatus } from '../../core/matching/types/application.ts';
import { toApplication, withDaysAndPlans } from './application-rows.ts';
import { toDesiredCompany } from './desired-company.ts';
import { PrismaService } from './prisma.service.ts';
import { clientOf } from './transaction-client.ts';
import { violatedIndex } from './violated-index.ts';

@Injectable()
export class PrismaApplicationsRepository implements ApplicationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(application: ApplicationRecord, tx?: Transaction): Promise<Application> {
    const client = clientOf(this.prisma, tx);
    try {
      const row = await client.application.create({
        data: {
          userId: application.userId,
          eventId: application.eventId,
          desiredCompany: toDesiredCompany[application.desiredCompany],
          preferredGender: application.preferredGender,
          ageMin: application.ageMin,
          ageMax: application.ageMax,
          sessions: { create: application.sessionIds.map((sessionId) => ({ sessionId })) },
          afterEventPlans: { create: application.afterEventPlans.map((plan) => ({ plan })) },
        },
        include: withDaysAndPlans,
      });
      return toApplication(row);
    } catch (error) {
      // The service checks first; of two applications at once, the index stops the second.
      if (violatedIndex(error) === 'applications_user_id_event_id_active_key') {
        throw new DomainError('ALREADY_APPLIED', 'The user is already in the pool of this event');
      }
      throw error;
    }
  }

  async findPool(sessionIds: string[], tx: Transaction): Promise<Application[]> {
    return this.findOnSessions(sessionIds, 'in_pool', tx);
  }

  async findById(id: string, tx?: Transaction): Promise<Application | undefined> {
    const row = await clientOf(this.prisma, tx).application.findUnique({ where: { id }, include: withDaysAndPlans });
    return row ? toApplication(row) : undefined;
  }

  async findByUserAndEvent(userId: string, eventId: string, tx?: Transaction): Promise<Application[]> {
    const rows = await clientOf(this.prisma, tx).application.findMany({
      where: { userId, eventId },
      include: withDaysAndPlans,
    });
    return rows.map(toApplication);
  }

  async findByUser(userId: string, statuses: ApplicationStatus[], tx?: Transaction): Promise<Application[]> {
    const rows = await clientOf(this.prisma, tx).application.findMany({
      where: { userId, status: { in: statuses } },
      include: withDaysAndPlans,
    });
    return rows.map(toApplication);
  }

  async findListed(userId: string, statuses: ApplicationStatus[]): Promise<Application[]> {
    const rows = await this.prisma.application.findMany({
      where: { userId, OR: [{ status: { in: statuses } }, { status: 'no_match', dismissedAt: null }] },
      include: withDaysAndPlans,
    });
    return rows.map(toApplication);
  }

  async withdraw(id: string, from: ApplicationStatus[], tx: Transaction): Promise<Application | undefined> {
    const client = clientOf(this.prisma, tx);
    const { count } = await client.application.updateMany({
      where: { id, status: { in: from } },
      data: { status: 'withdrawn' },
    });
    if (count === 0) {
      return undefined;
    }
    return toApplication(await client.application.findUniqueOrThrow({ where: { id }, include: withDaysAndPlans }));
  }

  async markNoMatch(ids: string[], tx: Transaction): Promise<void> {
    await clientOf(this.prisma, tx).application.updateMany({
      where: { id: { in: ids }, status: { in: ['in_pool', 'paused'] } },
      data: { status: 'no_match' },
    });
  }

  async strike(ids: string[], removeAt: number, tx: Transaction): Promise<Application[]> {
    const client = clientOf(this.prisma, tx);
    const struck = await client.application.findMany({
      where: { id: { in: ids }, status: 'paired' },
      select: { id: true },
    });
    const struckIds = struck.map(({ id }) => id);
    await client.application.updateMany({
      where: { id: { in: struckIds } },
      data: { status: 'paused', noResponseCount: { increment: 1 } },
    });
    await client.application.updateMany({
      where: { id: { in: struckIds }, noResponseCount: { gte: removeAt } },
      data: { status: 'removed' },
    });
    const rows = await client.application.findMany({ where: { id: { in: struckIds } }, include: withDaysAndPlans });
    return rows.map(toApplication);
  }

  async resume(id: string): Promise<boolean> {
    const { count } = await this.prisma.application.updateMany({
      where: { id, status: 'paused' },
      data: { status: 'in_pool' },
    });
    return count > 0;
  }

  async dismiss(id: string): Promise<boolean> {
    const { count } = await this.prisma.application.updateMany({
      where: { id, status: 'no_match' },
      data: { dismissedAt: new Date() },
    });
    return count > 0;
  }

  async findBySessions(sessionIds: string[], statuses: ApplicationStatus[], tx?: Transaction): Promise<Application[]> {
    return this.findOnSessions(sessionIds, { in: statuses }, tx);
  }

  async cancel(ids: string[], from: ApplicationStatus[], tx?: Transaction): Promise<void> {
    await clientOf(this.prisma, tx).application.updateMany({
      where: { id: { in: ids }, status: { in: from } },
      data: { status: 'cancelled' },
    });
  }

  async removeDays(ids: string[], sessionIds: string[], tx?: Transaction): Promise<void> {
    await clientOf(this.prisma, tx).applicationSession.deleteMany({
      where: { applicationId: { in: ids }, sessionId: { in: sessionIds } },
    });
  }

  async moveDay(fromSessionId: string, toSessionId: string, tx?: Transaction): Promise<void> {
    const client = clientOf(this.prisma, tx);
    const waiting = await client.applicationSession.findMany({ where: { sessionId: fromSessionId } });
    // An application that waits on both keeps its one row for the new session.
    await client.applicationSession.createMany({
      data: waiting.map(({ applicationId }) => ({ applicationId, sessionId: toSessionId })),
      skipDuplicates: true,
    });
    await client.applicationSession.deleteMany({ where: { sessionId: fromSessionId } });
  }

  /** The applications with the status that list one of the sessions among their days, the earliest first. */
  private async findOnSessions(
    sessionIds: string[],
    status: ApplicationStatus | { in: ApplicationStatus[] },
    tx?: Transaction,
  ): Promise<Application[]> {
    const rows = await clientOf(this.prisma, tx).application.findMany({
      where: { status, sessions: { some: { sessionId: { in: sessionIds } } } },
      include: withDaysAndPlans,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toApplication);
  }
}
