import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Supplier } from './supplier.entity';

@Entity('purchase_price_history')
export class PurchasePriceHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Supplier, { nullable: false })
  @JoinColumn({ name: 'supplier_id' })
  supplier: Supplier;

  @Column()
  supplierId: string;

  @Column()
  ingredientId: string;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  unitCost: number;

  @CreateDateColumn()
  effectiveFrom: Date;

  @Column({ type: 'text', nullable: true })
  sourceType: string | null;

  @Column({ type: 'text', nullable: true })
  sourceId: string | null;
}
