import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { MenuCategory } from './menuCategory.entity';
import { MenuItem } from './menuItem.entity';
import { Table } from './table.entity';
import { DeliveryZone } from './deliveryZone.entity';
import { Order } from './order.entity';

export enum BranchStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Entity('branches')
export class Branch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  address: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  gstNumber: string;

  @Column({
    type: 'enum',
    enum: BranchStatus,
    default: BranchStatus.ACTIVE,
  })
  status: BranchStatus;

  @Column({ default: true })
  isOnlineOrderingEnabled: boolean;

  @Column({ default: true })
  isQrOrderingEnabled: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => User, (user) => user.branch)
  users: User[];

  @OneToMany(() => MenuCategory, (category) => category.branch)
  categories: MenuCategory[];

  @OneToMany(() => MenuItem, (item) => item.branch)
  items: MenuItem[];

  @OneToMany(() => Table, (table) => table.branch)
  tables: Table[];

  @OneToMany(() => DeliveryZone, (zone) => zone.branch)
  zones: DeliveryZone[];

  @OneToMany(() => Order, (order) => order.branch)
  orders: Order[];
}
