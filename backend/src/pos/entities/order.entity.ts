import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { OrderType } from '../../common/enums/order-type.enum';
import { OrderItem } from './order-item.entity';
import { Payment } from './payment.entity';

@Entity('resto_orders')
export class Order {
  @PrimaryColumn() id: string;
  @Column({ unique: true }) orderNumber: string;
  @Column({ nullable: true }) idempotencyKey: string;
  @Column({ type: 'varchar', length: 20 }) type: OrderType;
  @Column({ nullable: true }) tableId: string;
  @Column({ nullable: true }) waiterId: string;
  @Column({ nullable: true }) customerName: string;
  @Column({ nullable: true }) customerPhone: string;
  @Column({ nullable: true }) deliveryAddress: string;
  @Column({ nullable: true }) splitFromOrderId: string;
  @Column({ type: 'varchar', length: 20, default: OrderStatus.OPEN }) status: OrderStatus;
  @Column('int', { default: 0 }) subtotalCents: number;
  @Column('int', { default: 0 }) discountCents: number;
  @Column('int', { default: 0 }) taxableCents: number;
  @Column('int', { default: 0 }) cgstCents: number;
  @Column('int', { default: 0 }) sgstCents: number;
  @Column('int', { default: 0 }) igstCents: number;
  @Column('int', { default: 0 }) totalTaxCents: number;
  @Column('int', { default: 0 }) totalCents: number;
  @Column('int', { default: 0 }) paidCents: number;
  @Column({ type: 'varchar', length: 20, default: 'pending' }) paymentStatus: string;
  @Column({ nullable: true }) taxMode: 'intra' | 'inter';
  @Column('int', { default: 0 }) gstRatePercent: number;
  @Column({ default: false }) isOffline: boolean;
  @Column({ nullable: true }) deviceId: string;
  @Column({ nullable: true }) heldAt: Date;
  @Column({ nullable: true }) resumedAt: Date;
  @Column({ nullable: true }) voidedAt: Date;
  @Column({ nullable: true }) voidedBy: string;
  @Column({ nullable: true }) voidReason: string;
  @Column({ nullable: true }) approvedBy: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @OneToMany(() => OrderItem, (item) => item.order) items: OrderItem[];
  @OneToMany(() => Payment, (p) => p.order) payments: Payment[];
}
