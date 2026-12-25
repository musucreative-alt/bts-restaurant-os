import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { PurchaseRequisition } from './purchase-requisition.entity';

@Entity('purchase_requisition_lines')
export class PurchaseRequisitionLine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => PurchaseRequisition,
    (requisition) => requisition.lines,
    { nullable: false },
  )
  @JoinColumn({ name: 'requisition_id' })
  requisition: PurchaseRequisition;

  @Column()
  requisitionId: string;

  @Column()
  ingredientId: string;

  @Column()
  quantity: number;

  @Column({ type: 'text', nullable: true })
  unit: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 4, nullable: true })
  estimatedUnitCost: number | null;

  @CreateDateColumn()
  createdAt: Date;
}
