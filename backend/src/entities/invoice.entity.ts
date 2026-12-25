import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Order } from './order.entity';

@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Order, { nullable: true })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @Column({ nullable: true })
  orderId: string;

  @Column({ unique: true })
  invoiceNumber: string;

  @Column({ nullable: true })
  gstNumber: string;

  @Column({ nullable: true })
  customerGstNumber: string;

  @Column({ nullable: true })
  pdfPath: string;

  @Column({ default: false })
  whatsappSent: boolean;

  @Column({ nullable: true })
  whatsappSentAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
