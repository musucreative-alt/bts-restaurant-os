import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Supplier } from './supplier.entity';
import { PurchaseInvoice } from './purchase-invoice.entity';

@Entity('supplier_payments')
export class SupplierPayment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Supplier, { nullable: false })
  @JoinColumn({ name: 'supplier_id' })
  supplier: Supplier;

  @Column()
  supplierId: string;

  @ManyToOne(() => PurchaseInvoice, { nullable: true })
  @JoinColumn({ name: 'invoice_id' })
  invoice: PurchaseInvoice | null;

  @Column({ type: 'text', nullable: true })
  invoiceId: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @CreateDateColumn()
  paymentDate: Date;

  @Column({ type: 'text', nullable: true })
  method: string | null;

  @Column({ type: 'text', nullable: true })
  reference: string | null;
}
