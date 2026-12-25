import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PurchaseOrder } from './purchase-order.entity';

@Entity('purchase_order_lines')
export class PurchaseOrderLine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => PurchaseOrder, (order) => order.lines, { nullable: false })
  @JoinColumn({ name: 'order_id' })
  order: PurchaseOrder;

  @Column()
  ingredientId: string;

  @Column({ type: 'text', nullable: true })
  batchNo: string | null;

  @Column({ type: 'date', nullable: true })
  expiryDate: Date | null;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantityOrdered: number;

  @Column({ type: 'decimal', precision: 10, scale: 3, default: 0 })
  quantityReceived: number;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  unitCost: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  lineTotal: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
