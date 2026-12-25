import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../common/entities/audit-log.entity';

export interface AuditLogInput {
  actorId: string | null;
  action: string; // CREATE | UPDATE | DELETE | LOGIN | LOGOUT | REFRESH | VOID | ...
  module: string; // users | restaurants | branches | billing | orders | ...
  entityId: string | null;
  entityType: string | null;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  ip: string | null;
  restaurantId: string | null;
  branchId: string | null;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repo: Repository<AuditLog>,
  ) {}

  async log(input: AuditLogInput): Promise<AuditLog> {
    const entry = this.repo.create();
    Object.assign(entry, {
      actorId: input.actorId,
      action: input.action,
      module: input.module,
      entityId: input.entityId,
      entityType: input.entityType,
      oldValues: input.oldValues ?? null,
      newValues: input.newValues ?? null,
      ipAddress: input.ip,
      restaurantId: input.restaurantId,
      branchId: input.branchId,
      reason: `${input.action} ${input.module}`,
    });
    return this.repo.save(entry);
  }

  async list(filters: {
    module?: string;
    entityId?: string;
    actorId?: string;
    restaurantId?: string;
    branchId?: string;
    from?: string;
    to?: string;
    limit?: number;
  }): Promise<AuditLog[]> {
    const qb = this.repo.createQueryBuilder('al');
    if (filters.module) qb.andWhere('al.module = :module', { module: filters.module });
    if (filters.entityId) qb.andWhere('al.entityId = :entityId', { entityId: filters.entityId });
    if (filters.actorId) qb.andWhere('al.userId = :actorId', { actorId: filters.actorId });
    if (filters.restaurantId) qb.andWhere('al.restaurantId = :restaurantId', { restaurantId: filters.restaurantId });
    if (filters.branchId) qb.andWhere('al.branchId = :branchId', { branchId: filters.branchId });
    if (filters.from) qb.andWhere('al.createdAt >= :from', { from: new Date(filters.from) });
    if (filters.to) qb.andWhere('al.createdAt <= :to', { to: new Date(filters.to) });
    qb.orderBy('al.createdAt', 'DESC');
    qb.take(filters.limit ?? 100);
    return qb.getMany();
  }

  async findOne(id: string): Promise<AuditLog> {
    const entry = await this.repo.findOneBy({ id });
    if (!entry) throw new NotFoundException('Audit log not found');
    return entry;
  }
}
