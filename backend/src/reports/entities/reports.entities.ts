import { BaseEntity } from '../../common/entities/base.entity';
import { Entity, Column } from 'typeorm';

export enum ReportType {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  YEARLY = 'YEARLY',
}

export enum ItemMovement {
  BEST = 'BEST',
  SLOW = 'SLOW',
}

@Entity()
export class SalesDailyWeeklyMonthly extends BaseEntity {
  @Column({ type: 'enum', enum: ReportType })
  reportType: ReportType;

  @Column()
  reportDate: Date;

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
}

@Entity()
export class SalesByItem extends BaseEntity {
  @Column()
  itemId: string;

  @Column({ nullable: true })
  itemName: string | null;

  @Column()
  salesDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  quantitySold: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  revenue: number;

  @Column('int')
  orderCount: number;
}

@Entity()
export class SalesByCategory extends BaseEntity {
  @Column()
  categoryId: string;

  @Column({ nullable: true })
  categoryName: string | null;

  @Column()
  salesDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  revenue: number;

  @Column('int')
  orderCount: number;
}

@Entity()
export class SalesByEmployee extends BaseEntity {
  @Column()
  employeeId: string;

  @Column({ nullable: true })
  employeeName: string | null;

  @Column()
  salesDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  revenue: number;

  @Column('int')
  orderCount: number;
}

@Entity()
export class SalesByPaymentMethod extends BaseEntity {
  @Column()
  paymentMethod: string;

  @Column()
  salesDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  revenue: number;

  @Column('int')
  transactionCount: number;
}

@Entity()
export class ItemMovementReport extends BaseEntity {
  @Column()
  itemId: string;

  @Column({ nullable: true })
  itemName: string | null;

  @Column({ type: 'enum', enum: ItemMovement })
  movementType: ItemMovement;

  @Column()
  evaluationDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  quantitySold: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  revenue: number;

  @Column('int')
  rank: number;
}

@Entity()
export class InventoryValuation extends BaseEntity {
  @Column()
  itemId: string;

  @Column({ nullable: true })
  itemName: string | null;

  @Column({ nullable: true })
  categoryId: string | null;

  @Column()
  valuationDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  quantityOnHand: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  unitCost: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  totalValue: number;

  @Column({ nullable: true })
  unit: string | null;
}

@Entity()
export class FoodCostWastage extends BaseEntity {
  @Column()
  itemId: string;

  @Column({ nullable: true })
  itemName: string | null;

  @Column()
  recordDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  foodCost: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  wastageCost: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  wastagePercentage: number;

  @Column({ nullable: true })
  wastageReason: string | null;
}

@Entity()
export class ExpensesProfitability extends BaseEntity {
  @Column()
  reportDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  revenue: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  cogs: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  operatingExpenses: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  grossProfit: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  netProfit: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  profitMargin: number;

  @Column('jsonb', { nullable: true })
  expenseBreakdown: Record<string, number> | null;
}

@Entity()
export class HourlySalesTrend extends BaseEntity {
  @Column()
  salesDate: Date;

  @Column('int')
  hourOfDay: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  revenue: number;

  @Column('int')
  orderCount: number;
}

@Entity()
export class BranchComparison extends BaseEntity {
  @Column({ nullable: true })
  branchName: string | null;

  @Column()
  comparisonDate: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  revenue: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  expenses: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  netProfit: number;

  @Column('int')
  orderCount: number;

  @Column('int')
  customerCount: number;
}
