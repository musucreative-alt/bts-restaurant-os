import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Recipe } from './recipe.entity';

@Entity('recipe_cost_snapshots')
export class RecipeCostSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Recipe, { nullable: false })
  @JoinColumn({ name: 'recipe_id' })
  recipe: Recipe;

  @Column()
  recipeId: string;

  @Column({ type: 'decimal', precision: 10, scale: 4 })
  ingredientCostPerPortion: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalRecipeCost: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  sellingPrice: number | null;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  foodCostPct: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  grossProfit: number | null;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  grossProfitPct: number | null;

  @CreateDateColumn()
  computedAt: Date;
}
