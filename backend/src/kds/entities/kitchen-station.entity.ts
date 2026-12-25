import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('resto_kitchen_stations')
export class KitchenStation {
  @PrimaryColumn() id: string;
  @Column({ unique: true }) code: string;
  @Column() name: string;
  @Column({ default: true }) active: boolean;
  @Column('int', { default: 0 }) displayOrder: number;
  @CreateDateColumn() createdAt: Date;
}
