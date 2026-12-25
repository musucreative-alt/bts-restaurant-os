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

@Entity('low_stock_notifications')
export class LowStockNotification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branchId: string;

  @ManyToOne(() => Ingredient, { nullable: false })
  @JoinColumn({ name: 'ingredient_id' })
  ingredient: Ingredient;

  @Column()
  ingredientId: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  thresholdUsed: number;

  @Column({ default: false })
  isAcknowledged: boolean;

  @Column({ type: 'datetime', nullable: true })
  acknowledgedAt: Date | null;

  @CreateDateColumn()
  notifiedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
