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
import { MenuItem } from './menuItem.entity';

export enum AllergenType {
  GLUTEN = 'gluten',
  DAIRY = 'dairy',
  NUTS = 'nuts',
  PEANUTS = 'peanuts',
  SHELLFISH = 'shellfish',
  FISH = 'fish',
  SOY = 'soy',
  EGGS = 'eggs',
  SESAME = 'sesame',
  SULFITES = 'sulfites',
  CELERY = 'celery',
  LUPIN = 'lupin',
  MOLLUSCS = 'molluscs',
  MUSTARD = 'mustard',
  NONE = 'none',
}

export enum DietaryPreference {
  VEGAN = 'vegan',
  VEGETARIAN = 'vegetarian',
  PESCATARIAN = 'pescatarian',
  KETO = 'keto',
  PALEO = 'paleo',
  HALAL = 'halal',
  KOSHER = 'kosher',
  GLUTEN_FREE = 'gluten_free',
  DAIRY_FREE = 'dairy_free',
  NUT_FREE = 'nut_free',
  LOW_SODIUM = 'low_sodium',
  LOW_CARB = 'low_carb',
}

@Entity('menu_allergens')
export class MenuAllergen {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  menuItemId: string;

  @Column({ type: 'enum', enum: AllergenType })
  allergen: AllergenType;

  @Column({ default: false })
  contains: boolean;

  @Column({ default: false })
  mayContain: boolean;

  @ManyToOne(() => MenuItem)
  @JoinColumn({ name: 'menu_item_id' })
  menuItem: MenuItem;

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('menu_dietary')
export class MenuDietary {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  menuItemId: string;

  @Column({ type: 'enum', enum: DietaryPreference })
  preference: DietaryPreference;

  @Column({ default: true })
  suitable: boolean;

  @ManyToOne(() => MenuItem)
  @JoinColumn({ name: 'menu_item_id' })
  menuItem: MenuItem;

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('menu_item_course')
export class MenuItemCourse {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  menuItemId: string;

  @Column({ type: 'enum', enum: ['aperitif', 'starter', 'main', 'dessert', 'digestif', 'cheese', 'salad', 'soup'] })
  course: 'aperitif' | 'starter' | 'main' | 'dessert' | 'digestif' | 'cheese' | 'salad' | 'soup';

  @Column('int', { default: 1 })
  courseOrder: number;

  @Column({ default: 15 })
  estimatedMinutes: number;

  @ManyToOne(() => MenuItem)
  @JoinColumn({ name: 'menu_item_id' })
  menuItem: MenuItem;

  @CreateDateColumn()
  createdAt: Date;
}
