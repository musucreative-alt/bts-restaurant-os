import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('resto_reservations')
export class Reservation {
  @PrimaryColumn() id: string;
  @Column() tableId: string;
  @Column() customerName: string;
  @Column({ nullable: true }) customerPhone: string;
  @Column('int') partySize: number;
  @Column() reservationAt: Date;
  @Column({ type: 'varchar', length: 20, default: 'confirmed' }) status: 'confirmed' | 'seated' | 'cancelled' | 'no-show';
  @CreateDateColumn() createdAt: Date;
}
