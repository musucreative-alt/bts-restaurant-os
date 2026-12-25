import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'actor_id', nullable: true })
  actorId: string | null;

  @Column({ name: 'actor_email', length: 200, nullable: true })
  actorEmail: string | null;

  @Column({ length: 100 })
  action: string; // CREATE | UPDATE | DELETE | LOGIN | LOGOUT | REFRESH | ...

  @Column({ length: 100 })
  module: string; // users | restaurants | branches | billing | ...

  @Column({ name: 'entity_id', length: 255, nullable: true })
  entityId: string | null;

  @Column({ name: 'entity_type', length: 100, nullable: true })
  entityType: string | null;

  @Column('jsonb', { name: 'old_values', nullable: true })
  oldValues: Record<string, unknown> | null;

  @Column('jsonb', { name: 'new_values', nullable: true })
  newValues: Record<string, unknown> | null;

  @Column({ name: 'ip_address', length: 45, nullable: true })
  ipAddress: string | null;

  @Column({ name: 'restaurant_id', nullable: true })
  restaurantId: string | null;

  @Column({ name: 'branch_id', nullable: true })
  branchId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
