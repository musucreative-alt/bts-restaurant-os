import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Ingredient } from './ingredient.entity';

@Entity('stock_batches')
export class StockBatch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Ingredient, { nullable: false })
  @JoinColumn({ name: 'ingredient_id' })
  ingredient: Ingredient;

  @Column()
  ingredientId: string;

  @Column()
  batchNo: string;

  @Column({ type: 'date', nullable: true })
  expiryDate: Date | null;

  @Column({ default: () => 'CURRENT_TIMESTAMP' })
  receivedAt: Date;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantityReceived: number;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantityRemaining: number;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  unitCost: number;

  @Column({ type: 'text', nullable: true })
  purchaseOrderLineId: string | null;

  @Column({ default: true })
  isActive: boolean;

  @UpdateDateColumn()
  updatedAt: Date;
}
