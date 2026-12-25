import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 100 })
  code: string; // e.g. 'billing:read'

  @Column({ length: 100 })
  module: string; // e.g. 'billing'

  @Column({ nullable: true, length: 200 })
  description: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
