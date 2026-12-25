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
import { Branch } from './branch.entity';
import { MenuItem } from './menuItem.entity';

export enum VipTier {
  SILVER = 'silver',
  GOLD = 'gold',
  PLATINUM = 'platinum',
  BLACK = 'black',
}

@Entity('vip_guests')
export class VipGuest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branchId: string;

  @Column({ unique: true })
  email: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ nullable: true })
  phone: string | null;

  @Column({ type: 'enum', enum: VipTier, default: VipTier.SILVER })
  tier: VipTier;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  lifetimeSpend: number;

  @Column('int', { default: 0 })
  visitCount: number;

  @Column({ nullable: true })
  lastVisit: Date | null;

  @Column({ nullable: true })
  favoriteTable: string | null;

  @Column({ nullable: true })
  favoriteWine: string | null;

  @Column({ nullable: true })
  favoriteDish: string | null;

  @Column({ nullable: true })
  dietaryRestrictions: string | null;

  @Column({ nullable: true })
  allergies: string | null;

  @Column({ nullable: true })
  birthday: Date | null;

  @Column({ nullable: true })
  anniversary: Date | null;

  @Column({ nullable: true })
  notes: string | null;

  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => Branch)
  @JoinColumn({ name: 'branch_id' })
  branch: Branch;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('table_turnover')
export class TableTurnover {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branchId: string;

  @Column()
  tableId: string;

  @Column('int')
  covers: number;

  @Column('decimal', { precision: 10, scale: 2 })
  revenue: number;

  @Column('int')
  durationMinutes: number;

  @Column()
  openedAt: Date;

  @Column({ nullable: true })
  closedAt: Date | null;

  @Column({ nullable: true })
  waiterId: string | null;

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('tasting_menus')
export class TastingMenu {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  branchId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string | null;

  @Column('decimal', { precision: 10, scale: 2 })
  pricePerPerson: number;

  @Column('int')
  minCovers: number;

  @Column('int')
  maxCovers: number;

  @Column('int')
  estimatedDurationMinutes: number;

  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => Branch)
  @JoinColumn({ name: 'branch_id' })
  branch: Branch;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('tasting_menu_items')
export class TastingMenuItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tastingMenuId: string;

  @Column()
  menuItemId: string;

  @Column('int')
  courseOrder: number;

  @Column({ type: 'enum', enum: ['aperitif', 'starter', 'main', 'dessert', 'digestif', 'cheese', 'salad', 'soup'] })
  course: 'aperitif' | 'starter' | 'main' | 'dessert' | 'digestif' | 'cheese' | 'salad' | 'soup';

  @ManyToOne(() => MenuItem)
  @JoinColumn({ name: 'menu_item_id' })
  menuItem: MenuItem;

  @CreateDateColumn()
  createdAt: Date;
}
