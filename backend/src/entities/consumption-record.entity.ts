import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Ingredient } from './ingredient.entity';

@Entity('consumption_records')
export class ConsumptionRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  orderId: string;

  @Column({ type: 'text', nullable: true })
  orderItemId: string | null;

  @Column()
  branchId: string;

  @Column()
  menuItemId: string;

  @Column({ type: 'text', nullable: true })
  menuItemCode: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantitySold: number;

  @ManyToOne(() => Ingredient, { nullable: false })
  @JoinColumn({ name: 'ingredient_id' })
  ingredient: Ingredient;

  @Column()
  ingredientId: string;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  theoreticalQuantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  actualQuantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  variance: number;

  @CreateDateColumn()
  recordedAt: Date;
}
