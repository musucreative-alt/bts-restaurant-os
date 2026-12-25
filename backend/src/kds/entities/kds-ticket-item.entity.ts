import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { KdsItemStatus } from '../../common/enums/kds-item-status.enum';
import { Order } from '../../pos/entities/order.entity';

@Entity('resto_kds_ticket_items')
export class KdsTicketItem {
  @PrimaryColumn() id: string;
  @Column() orderId: string;
  @Column() orderItemId: string;
  @Column() station: string;
  @Column({ type: 'varchar', length: 20, default: KdsItemStatus.PENDING }) status: string;
  @Column('int', { default: 0 }) priority: number;
  @Column('int', { default: 60 }) estimatedMinutes: number;
  @Column({ nullable: true }) startedAt: Date | null;
  @Column({ nullable: true }) readyAt: Date | null;
  @Column({ nullable: true }) rejectedAt: Date | null;
  @Column({ nullable: true }) rejectedReason: string | null;
  @Column({ nullable: true }) delayedReason: string | null;
  @Column({ nullable: true }) notifiedWaiterAt: Date | null;
  @CreateDateColumn() createdAt: Date;
  @ManyToOne(() => Order) @JoinColumn({ name: 'orderId' }) order: Order;
}
