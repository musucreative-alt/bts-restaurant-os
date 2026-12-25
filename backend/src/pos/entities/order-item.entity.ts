import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { KdsItemStatus } from '../../common/enums/kds-item-status.enum';
import { Order } from './order.entity';

@Entity('resto_order_items')
export class OrderItem {
  @PrimaryColumn() id: string;
  @Column() orderId: string;
  @Column() productId: string;
  @Column() name: string;
  @Column('int') unitPriceCents: number;
  @Column('int') qty: number;
  @Column({ nullable: true }) variation: string;
  @Column({ nullable: true }) addOns: string;
  @Column({ nullable: true }) specialInstructions: string;
  @Column('int', { default: 0 }) itemDiscountCents: number;
  @Column({ default: false }) complimentary: boolean;
  @Column({ type: 'varchar', length: 20, default: KdsItemStatus.PENDING }) kitchenStatus: string;
  @Column({ nullable: true }) kitchenStation: string;
  @Column('int', { default: 0 }) priority: number;
  @Column({ nullable: true }) preparedAt: Date;
  @Column({ nullable: true }) rejectedAt: Date;
  @Column({ nullable: true }) rejectedReason: string;
  @Column({ nullable: true }) delayedReason: string;
  @CreateDateColumn() createdAt: Date;
  @ManyToOne(() => Order) @JoinColumn({ name: 'orderId' }) order: Order;
}
