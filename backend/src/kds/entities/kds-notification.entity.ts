import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('resto_kds_notifications')
export class KdsNotification {
  @PrimaryColumn() id: string;
  @Column() orderId: string;
  @Column() station: string;
  @Column() type: 'ready' | 'delayed' | 'rejected';
  @Column('text') message: string;
  @Column({ default: false }) acknowledged: boolean;
  @CreateDateColumn() createdAt: Date;
}
