import { BaseEntity } from '../../common/entities/base.entity';
import {
  Entity,
  Column,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum PaymentStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  VOIDED = 'VOIDED',
}

export enum TxnType {
  SALE = 'SALE',
  REFUND = 'REFUND',
  EXPENSE = 'EXPENSE',
  PAYOUT = 'PAYOUT',
  DEPOSIT = 'DEPOSIT',
  TRANSFER = 'TRANSFER',
}

@Entity()
export class DailySalesSummary extends BaseEntity {
  @Column('date')
  businessDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  totalSales: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  totalTax: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  totalDiscount: number;

  @Column('int')
  orderCount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  averageOrderValue: number;

  @Column('jsonb', { nullable: true })
  paymentMethodBreakdown: Record<string, number> | null;

  @Column('jsonb', { nullable: true })
  cgstSgstIgstBreakdown: Record<string, number> | null;

  @Column({ default: false })
  isClosed: boolean;

  @Column({ nullable: true })
  closedBy: string | null;

  @Column({ nullable: true })
  closedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity()
export class CashBankTransaction extends BaseEntity {
  @Column({ unique: true })
  transactionNumber: string;

  @Column({ type: 'enum', enum: TxnType })
  type: TxnType;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  amount: number;

  @Column({ nullable: true })
  paymentMethod: string | null;

  @Column({ nullable: true })
  reference: string | null;

  @Column({ nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Column({ nullable: true })
  bankAccountId: string | null;

  @Column({ nullable: true })
  counterpartyId: string | null;

  @Column()
  transactionDate: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity()
export class ExpenseCategory extends BaseEntity {
  @Column({ unique: true })
  name: string;

  @Column({ nullable: true })
  description: string | null;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isTaxDeductible: boolean;
}

@Entity()
export class Expense extends BaseEntity {
  @Column({ unique: true })
  expenseNumber: string;

  @Column()
  categoryId: string;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  amount: number;

  @Column({ nullable: true })
  vendor: string | null;

  @Column({ nullable: true })
  description: string | null;

  @Column()
  expenseDate: Date;

  @Column({ default: 'PENDING' })
  status: string;

  @Column({ nullable: true })
  receiptUrl: string | null;

  @Column({ nullable: true })
  approvedBy: string | null;

  @Column({ nullable: true })
  approvedAt: Date | null;
}

@Entity()
export class CashInOut extends BaseEntity {
  @Column({ unique: true })
  referenceNumber: string;

  @Column({ type: 'enum', enum: ['CASH_IN', 'CASH_OUT'] })
  type: 'CASH_IN' | 'CASH_OUT';

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  amount: number;

  @Column({ nullable: true })
  reason: string | null;

  @Column()
  transactionDate: Date;

  @Column({ nullable: true })
  cashierId: string | null;

  @Column({ nullable: true })
  shiftId: string | null;
}

@Entity()
export class PaymentReconciliation extends BaseEntity {
  @Column({ unique: true })
  reconciliationNumber: string;

  @Column()
  reconciliationDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  expectedAmount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  actualAmount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  variance: number;

  @Column({ type: 'enum', enum: ['PENDING', 'MATCHED', 'MISMATCHED', 'APPROVED'], default: 'PENDING' })
  status: 'PENDING' | 'MATCHED' | 'MISMATCHED' | 'APPROVED';

  @Column({ nullable: true })
  notes: string | null;

  @Column({ nullable: true })
  reconciledBy: string | null;

  @Column({ nullable: true })
  reconciledAt: Date | null;
}

@Entity()
export class TaxReport extends BaseEntity {
  @Column({ unique: true })
  reportNumber: string;

  @Column({ type: 'enum', enum: ['CGST', 'SGST', 'IGST', 'UTGST'] })
  gstType: 'CGST' | 'SGST' | 'IGST' | 'UTGST';

  @Column()
  periodStart: Date;

  @Column()
  periodEnd: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  taxableAmount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  taxRate: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  taxAmount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  inputTaxCredit: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  netTaxPayable: number;

  @Column({ type: 'enum', enum: ['DRAFT', 'FILED', 'ACKNOWLEDGED'], default: 'DRAFT' })
  status: 'DRAFT' | 'FILED' | 'ACKNOWLEDGED';

  @Column({ nullable: true })
  gstnNumber: string | null;

  @Column({ nullable: true })
  filingReference: string | null;
}

@Entity()
export class PurchaseSummary extends BaseEntity {
  @Column({ unique: true })
  purchaseNumber: string;

  @Column()
  purchaseDate: Date;

  @Column()
  supplierId: string;

  @Column({ nullable: true })
  supplierName: string | null;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  subtotal: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  taxAmount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  discount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  total: number;

  @Column({ type: 'enum', enum: ['PENDING', 'RECEIVED', 'PARTIALLY_RECEIVED', 'CANCELLED'], default: 'PENDING' })
  status: 'PENDING' | 'RECEIVED' | 'PARTIALLY_RECEIVED' | 'CANCELLED';

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  amountPaid: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  outstandingBalance: number;
}

@Entity()
export class SalesSummary extends BaseEntity {
  @Column({ unique: true })
  saleNumber: string;

  @Column()
  saleDate: Date;

  @Column({ nullable: true })
  employeeId: string | null;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  subtotal: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  taxAmount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  discount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  total: number;

  @Column({ nullable: true })
  paymentMethod: string | null;

  @Column('int')
  itemCount: number;
}

@Entity()
export class ProfitAndLoss extends BaseEntity {
  @Column({ unique: true })
  reportNumber: string;

  @Column()
  periodStart: Date;

  @Column()
  periodEnd: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  totalRevenue: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  cogs: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  grossProfit: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  operatingExpenses: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  netProfit: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  netProfitMargin: number;

  @Column('jsonb', { nullable: true })
  breakdown: Record<string, any> | null;
}

@Entity()
export class ShiftClosing extends BaseEntity {
  @Column({ unique: true })
  shiftNumber: string;

  @Column()
  shiftDate: Date;

  @Column()
  cashierId: string;

  @Column({ nullable: true })
  cashierName: string | null;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  openingCash: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  cashIn: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  cashOut: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  expectedCash: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  actualCash: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  variance: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  cardSales: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  upiSales: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  cashSales: number;

  @Column('int')
  transactionCount: number;

  @Column({ type: 'enum', enum: ['OPEN', 'CLOSED', 'RECONCILED', 'DISPUTED'], default: 'OPEN' })
  status: 'OPEN' | 'CLOSED' | 'RECONCILED' | 'DISPUTED';

  @Column({ nullable: true })
  notes: string | null;

  @Column({ nullable: true })
  closedAt: Date | null;

  @Column({ nullable: true })
  closedBy: string | null;
}

@Entity()
export class CashierReconciliation extends BaseEntity {
  @Column({ unique: true })
  reconciliationNumber: string;

  @Column()
  reconciliationDate: Date;

  @Column()
  cashierId: string;

  @Column({ nullable: true })
  cashierName: string | null;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  expectedAmount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  actualAmount: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  variance: number;

  @Column({ type: 'enum', enum: ['PENDING', 'MATCHED', 'MISMATCHED', 'APPROVED'], default: 'PENDING' })
  status: 'PENDING' | 'MATCHED' | 'MISMATCHED' | 'APPROVED';

  @Column({ nullable: true })
  notes: string | null;

  @Column({ nullable: true })
  reconciledBy: string | null;

  @Column({ nullable: true })
  reconciledAt: Date | null;
}

@Entity()
export class SupplierBalance extends BaseEntity {
  @Column()
  supplierId: string;

  @Column({ nullable: true })
  supplierName: string | null;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  totalPurchases: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  totalPaid: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  outstandingBalance: number;

  @Column({ nullable: true })
  lastTransactionDate: Date | null;

  @Column({ nullable: true })
  notes: string | null;
}
