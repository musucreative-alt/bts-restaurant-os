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

@Entity('physical_stock_verifications')
export class PhysicalStockVerification {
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
  countedQuantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  systemQuantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  variance: number;

  @Column({ type: 'text', nullable: true })
  verifiedBy: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  verifiedAt: Date;
}
