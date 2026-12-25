import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RecipeIngredient } from './recipe-ingredient.entity';

@Entity('recipes')
export class Recipe {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', nullable: true })
  branchId: string | null;

  @Column()
  menuItemId: string;

  @Column({ type: 'text', nullable: true })
  menuItemCode: string | null;

  @Column()
  name: string;

  @Column({ type: 'decimal', precision: 10, scale: 3, default: 1 })
  portionSize: number;

  @Column({ default: 'pc' })
  portionUnit: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  sellingPrice: number | null;

  @Column({ type: 'text', nullable: true })
  instructions: string | null;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => RecipeIngredient, (ri) => ri.recipe)
  ingredients: RecipeIngredient[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
