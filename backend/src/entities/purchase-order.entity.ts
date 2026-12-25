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
import { PurchaseOrderLine } from './purchase-order-line.entity';

export type PurchaseOrderStatus =
  | 'draft'
  | 'sent'
  | 'confirmed'
  | 'partial'
  | 'received'
  | 'cancelled';

@Entity('purchase_orders')
export class PurchaseOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branchId: string;

  @Column()
  supplierId: string;

  @Column({ unique: true })
  poNo: string;

  @Column({ default: 'draft' })
  status: PurchaseOrderStatus;

  @CreateDateColumn()
  orderDate: Date;

  @Column({ type: 'date', nullable: true })
  expectedDate: Date | null;

  @Column({ type: 'date', nullable: true })
  receivedDate: Date | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalAmount: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => PurchaseOrderLine, (line) => line.order)
  lines: PurchaseOrderLine[];

  @UpdateDateColumn()
  updatedAt: Date;
}
