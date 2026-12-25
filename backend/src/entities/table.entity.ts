import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { Branch } from './branch.entity';
import { Order } from './order.entity';

export enum TableStatus {
  FREE = 'free',
  OCCUPIED = 'occupied',
  BLOCKED = 'blocked',
}

@Entity('tables')
export class Table {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Branch, (branch) => branch.tables, { nullable: true })
  @JoinColumn({ name: 'branch_id' })
  branch: Branch;

  @Column({ nullable: true })
  branchId: string;

  @Column()
  tableNumber: string;

  @Column({ unique: true })
  qrToken: string;

  @Column({
    type: 'enum',
    enum: TableStatus,
    default: TableStatus.FREE,
  })
  status: TableStatus;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Order, (order) => order.table)
  orders: Order[];
}
