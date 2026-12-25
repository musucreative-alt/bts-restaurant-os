import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { Order } from './order.entity';

@Entity('resto_payments')
export class Payment {
  @PrimaryColumn() id: string;
  @Column() orderId: string;
  @Column({ type: 'varchar', length: 20 }) method: string;
  @Column('int') amountCents: number;
  @Column({ type: 'varchar', length: 20, default: PaymentStatus.PENDING }) status: string;
  @Column({ nullable: true }) transactionId: string;
  @Column({ nullable: true }) reference: string;
  @Column({ nullable: true }) idempotencyKey: string;
  @Column({ nullable: true }) refundedAt: Date;
  @Column({ nullable: true }) refundedBy: string;
  @Column({ nullable: true }) refundReason: string;
  @Column('int', { default: 0 }) refundedCents: number;
  @CreateDateColumn() createdAt: Date;
  @ManyToOne(() => Order) @JoinColumn({ name: 'orderId' }) order: Order;
}
