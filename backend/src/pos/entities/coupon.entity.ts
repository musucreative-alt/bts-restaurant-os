import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('resto_coupons')
export class Coupon {
  @PrimaryColumn() id: string;
  @Column({ unique: true }) code: string;
  @Column() type: 'percent' | 'fixed';
  @Column('int') value: number;
  @Column('int', { default: 0 }) minOrderCents: number;
  @Column('int', { default: 0 }) maxDiscountCents: number;
  @Column({ default: true }) active: boolean;
  @Column({ nullable: true }) expiresAt: Date;
  @Column('int', { default: 0 }) usageLimit: number;
  @Column('int', { default: 0 }) usedCount: number;
  @CreateDateColumn() createdAt: Date;
}
