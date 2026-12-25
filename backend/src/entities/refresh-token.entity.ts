import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 255 })
  jti: string;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ default: false })
  revoked: boolean;

  @Column({ length: 45, nullable: true })
  ip: string | null;

  @Column({ length: 500, nullable: true })
  userAgent: string | null;

  @Column({ length: 255, nullable: true })
  replacedByToken: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
