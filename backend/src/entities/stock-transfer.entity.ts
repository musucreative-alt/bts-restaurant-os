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
import { StockBatch } from './stock-batch.entity';

export type StockTransferStatus =
  | 'draft'
  | 'approved'
  | 'completed'
  | 'rejected'
  | 'cancelled';

@Entity('stock_transfers')
export class StockTransfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  fromBranchId: string;

  @Column()
  toBranchId: string;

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
  quantity: number;

  @Column({ default: 'draft' })
  status: StockTransferStatus;

  @Column({ type: 'text', nullable: true })
  requestedBy: string | null;

  @Column({ type: 'text', nullable: true })
  approvedBy: string | null;

  @Column({ type: 'datetime', nullable: true })
  completedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
