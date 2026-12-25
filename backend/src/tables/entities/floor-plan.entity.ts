import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('resto_floor_plans')
export class FloorPlan {
  @PrimaryColumn() id: string;
  @Column({ unique: true }) name: string;
  @Column('text') data: string;
  @Column({ default: true }) active: boolean;
  @CreateDateColumn() createdAt: Date;
}
