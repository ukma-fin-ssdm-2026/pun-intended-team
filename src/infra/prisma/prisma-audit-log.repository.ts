// Written with the help of Claude
import { Injectable } from '@nestjs/common';
import { AuditLogRepository } from '../../core/moderation/repositories/audit-log.repository.ts';
import type { AuditEntry } from '../../core/jobs/types/audit-record.ts';
import { PrismaService } from './prisma.service.ts';

@Injectable()
export class PrismaAuditLogRepository implements AuditLogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditEntry, jobId?: string, at?: Date): Promise<void> {
    await this.prisma.auditLog.createMany({ data: [{ ...entry, jobId, createdAt: at }], skipDuplicates: true });
  }

  async has({
    actorId,
    action,
    targetType,
    targetId,
  }: Pick<AuditEntry, 'actorId' | 'action' | 'targetType' | 'targetId'>): Promise<boolean> {
    const found = await this.prisma.auditLog.findFirst({
      where: { actorId: actorId ?? null, action, targetType: targetType ?? null, targetId: targetId ?? null },
      select: { id: true },
    });
    return found !== null;
  }

  async deleteBefore(cutoff: Date): Promise<number> {
    const { count } = await this.prisma.auditLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
    return count;
  }
}
