import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum IngredientUnit {
  KG = 'kg',
  G = 'g',
  L = 'l',
  ML = 'ml',
  PC = 'pc',
  DOZEN = 'dozen',
}

@Entity('ingredients')
export class Ingredient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branchId: string;

  @Column()
  name: string;

  @Column()
  sku: string;

  @Column({ default: IngredientUnit.KG })
  unit: IngredientUnit;

  @Column({ type: 'varchar', nullable: true })
  category: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  reorderPoint: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  reorderQty: number;

  @Column({ type: 'decimal', precision: 10, scale: 4, default: 0 })
  currentUnitCost: number;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
