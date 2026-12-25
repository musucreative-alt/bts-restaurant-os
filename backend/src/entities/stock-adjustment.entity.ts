import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Ingredient } from './ingredient.entity';
import { StockBatch } from './stock-batch.entity';

export type StockAdjustmentReason =
  | 'count_correction'
  | 'damage'
  | 'donation'
  | 'other';

@Entity('stock_adjustments')
export class StockAdjustment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branchId: string;

  @ManyToOne(() => Ingredient, { nullable: false })
  @JoinColumn({ name: 'ingredient_id' })
  ingredient: Ingredient;

  @Column()
  ingredientId: string;

  @ManyToOne(() => StockBatch, { nullable: true })
  @JoinColumn({ name: 'batch_id' })
  batch: StockBatch | null;

  @Column({ type: 'text', nullable: true })
  batchId: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantityBefore: number;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantityDelta: number;

  @Column({ default: 'other' })
  reason: StockAdjustmentReason;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
