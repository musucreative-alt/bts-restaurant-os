import { Entity, PrimaryColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { CashDrawerEvent } from './cash-drawer-event.entity';

@Entity('resto_cash_drawer_sessions')
export class CashDrawerSession {
  @PrimaryColumn() id: string;
  @Column() openedBy: string;
  @Column('int') openingBalanceCents: number;
  @Column('int', { nullable: true }) closingBalanceCents: number;
  @Column({ type: 'varchar', length: 10, default: 'open' }) status: 'open' | 'closed';
  @CreateDateColumn() openedAt: Date;
  @Column({ nullable: true }) closedAt: Date;
  @OneToMany(() => CashDrawerEvent, (e) => e.session) events: CashDrawerEvent[];
}
