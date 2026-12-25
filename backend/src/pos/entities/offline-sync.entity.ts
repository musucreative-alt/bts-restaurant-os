import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('resto_offline_sync')
export class OfflineSync {
  @PrimaryColumn() id: string;
  @Column() entityType: string;
  @Column() entityId: string;
  @Column('text') payload: string;
  @Column({ type: 'varchar', length: 20, default: 'pending' }) status: 'pending' | 'synced' | 'failed';
  @Column({ nullable: true }) error: string;
  @CreateDateColumn() createdAt: Date;
  @Column({ nullable: true }) syncedAt: Date;
}
