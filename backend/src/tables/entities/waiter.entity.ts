import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('resto_waiters')
export class Waiter {
  @PrimaryColumn() id: string;
  @Column({ unique: true }) code: string;
  @Column() name: string;
  @Column({ default: true }) active: boolean;
  @CreateDateColumn() createdAt: Date;
}
