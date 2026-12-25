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
import { MenuCategory } from './menuCategory.entity';
import { OrderItem } from './orderItem.entity';

export enum ItemType {
  VEG = 'veg',
  NON_VEG = 'non_veg',
}

@Entity('menu_items')
export class MenuItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Branch, (branch) => branch.items, { nullable: true })
  @JoinColumn({ name: 'branch_id' })
  branch: Branch;

  @Column({ nullable: true })
  branchId: string;

  @ManyToOne(() => MenuCategory, (category) => category.items, { nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: MenuCategory;

  @Column({ nullable: true })
  categoryId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ default: 5 })
  gstRate: number;

  @Column({ nullable: true })
  hsnCode: string;

  @Column({
    type: 'enum',
    enum: ItemType,
    default: ItemType.VEG,
  })
  itemType: ItemType;

  @Column({ nullable: true })
  imageUrl: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: 0 })
  sortOrder: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => OrderItem, (item) => item.menuItem)
  orderItems: OrderItem[];
}
