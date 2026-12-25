import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Ingredient } from './ingredient.entity';
import { Supplier } from './supplier.entity';

@Entity('ingredient_price_logs')
export class IngredientPriceLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Ingredient, { nullable: false })
  @JoinColumn({ name: 'ingredient_id' })
  ingredient: Ingredient;

  @Column()
  ingredientId: string;

  @ManyToOne(() => Supplier, { nullable: true })
  @JoinColumn({ name: 'supplier_id' })
  supplier: Supplier | null;

  @Column({ type: 'text', nullable: true })
  supplierId: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  oldUnitCost: number;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  newUnitCost: number;

  @Column({ type: 'text', nullable: true })
  sourceType: string | null;

  @Column({ type: 'text', nullable: true })
  sourceId: string | null;

  @CreateDateColumn()
  changedAt: Date;
}
