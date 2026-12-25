import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Order } from '../entities/order.entity';

export enum FeedbackRating {
  ONE = 1,
  TWO = 2,
  THREE = 3,
  FOUR = 4,
  FIVE = 5,
}

export enum FeedbackSentiment {
  POSITIVE = 'positive',
  NEUTRAL = 'neutral',
  NEGATIVE = 'negative',
}

export enum FeedbackCategory {
  FOOD = 'food',
  SERVICE = 'service',
  AMBIENCE = 'ambience',
  OVERALL = 'overall',
}

@Entity('feedback')
export class Feedback {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  orderId: string | null;

  @Column({ nullable: true })
  customerId: string | null;

  @Column()
  customerName: string;

  @Column({ nullable: true })
  customerPhone: string | null;

  @Column({ type: 'enum', enum: FeedbackRating })
  rating: FeedbackRating;

  @Column({ nullable: true })
  comment: string | null;

  @Column({ type: 'enum', enum: FeedbackSentiment })
  sentiment: FeedbackSentiment;

  @Column('numeric', { precision: 3, scale: 2, default: 0 })
  sentimentScore: number;

  @Column({ type: 'enum', enum: FeedbackCategory, default: FeedbackCategory.OVERALL })
  category: FeedbackCategory;

  @Column({ default: true })
  isPublic: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Order)
  @JoinColumn({ name: 'orderId' })
  order: Order;
}
