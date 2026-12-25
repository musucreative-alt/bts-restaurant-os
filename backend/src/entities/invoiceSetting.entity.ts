import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('invoice_settings')
export class InvoiceSetting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 'INV' })
  prefix: string;

  @Column({ default: 4 })
  padding: number;

  @Column({ default: 1 })
  nextNumber: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
