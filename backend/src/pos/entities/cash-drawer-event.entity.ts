import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { CashDrawerSession } from './cash-drawer-session.entity';

@Entity('resto_cash_drawer_events')
export class CashDrawerEvent {
  @PrimaryColumn() id: string;
  @Column() sessionId: string;
  @Column({ type: 'varchar', length: 20 }) type: 'open' | 'print_trigger' | 'close';
  @Column({ nullable: true }) reason: string;
  @Column({ nullable: true }) triggeredBy: string;
  @CreateDateColumn() createdAt: Date;
  @ManyToOne(() => CashDrawerSession) @JoinColumn({ name: 'sessionId' }) session: CashDrawerSession;
}
