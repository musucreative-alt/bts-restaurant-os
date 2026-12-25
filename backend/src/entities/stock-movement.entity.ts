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

export type StockMovementType =
  | 'receipt'
  | 'adjustment'
  | 'transfer_in'
  | 'transfer_out'
  | 'wastage'
  | 'deduction'
  | 'verification';

@Entity('stock_movements')
export class StockMovement {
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

  @Column()
  type: StockMovementType;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 4, nullable: true })
  unitCost: number | null;

  @Column()
  referenceType: string;

  @Column({ type: 'text', nullable: true })
  referenceId: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
