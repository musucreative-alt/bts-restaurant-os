import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { TableStatus } from '../../common/enums/table-status.enum';

@Entity('resto_tables')
export class Table {
  @PrimaryColumn() id: string;
  @Column({ unique: true }) number: string;
  @Column({ nullable: true }) name: string;
  @Column({ type: 'varchar', length: 20, default: TableStatus.AVAILABLE }) status: TableStatus;
  @Column('int', { default: 4 }) capacity: number;
  @Column({ nullable: true }) floorPlanId: string;
  @Column('int', { default: 0 }) positionX: number;
  @Column('int', { default: 0 }) positionY: number;
  @Column({ nullable: true }) waiterId: string | null;
  @Column({ nullable: true }) currentOrderId: string | null;
  @Column({ nullable: true }) reservedUntil: Date | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
