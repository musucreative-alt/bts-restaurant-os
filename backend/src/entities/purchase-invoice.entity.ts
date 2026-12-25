import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { SupplierPayment } from './supplier-payment.entity';

export type InvoiceStatus =
  | 'draft'
  | 'received'
  | 'approved'
  | 'paid'
  | 'overdue';

@Entity('purchase_invoices')
export class PurchaseInvoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', nullable: true })
  orderId: string | null;

  @Column()
  supplierId: string;

  @Column({ unique: true })
  invoiceNo: string;

  @Column({ type: 'date' })
  invoiceDate: Date;

  @Column({ type: 'date' })
  dueDate: Date;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  taxAmount: number;

  @Column({ default: 'received' })
  status: InvoiceStatus;

  @Column({ default: false })
  isPoMatch: boolean;

  @OneToMany(() => SupplierPayment, (payment) => payment.invoice)
  payments: SupplierPayment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
