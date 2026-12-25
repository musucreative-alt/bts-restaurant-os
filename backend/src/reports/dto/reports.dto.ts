export class SalesDailyWeeklyMonthlyDto {
  reportType: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
  reportDate: string;
  totalSales: number;
  totalTax: number;
  totalDiscount: number;
  orderCount: number;
  averageOrderValue: number;
}

export class SalesByItemDto {
  itemId: string;
  itemName?: string;
  salesDate: string;
  quantitySold: number;
  revenue: number;
  orderCount: number;
}

export class SalesByCategoryDto {
  categoryId: string;
  categoryName?: string;
  salesDate: string;
  revenue: number;
  orderCount: number;
}

export class SalesByEmployeeDto {
  employeeId: string;
  employeeName?: string;
  salesDate: string;
  revenue: number;
  orderCount: number;
}

export class SalesByPaymentMethodDto {
  paymentMethod: string;
  salesDate: string;
  revenue: number;
  transactionCount: number;
}

export class ItemMovementReportDto {
  itemId: string;
  itemName?: string;
  movementType: 'BEST' | 'SLOW';
  evaluationDate: string;
  quantitySold: number;
  revenue: number;
  rank: number;
}

export class InventoryValuationDto {
  itemId: string;
  itemName?: string;
  categoryId?: string;
  valuationDate: string;
  quantityOnHand: number;
  unitCost: number;
  totalValue: number;
  unit?: string;
}

export class FoodCostWastageDto {
  itemId: string;
  itemName?: string;
  recordDate: string;
  foodCost: number;
  wastageCost: number;
  wastagePercentage: number;
  wastageReason?: string;
}

export class ExpensesProfitabilityDto {
  reportDate: string;
  revenue: number;
  cogs: number;
  operatingExpenses: number;
  grossProfit: number;
  netProfit: number;
  profitMargin: number;
  expenseBreakdown?: Record<string, number>;
}

export class HourlySalesTrendDto {
  salesDate: string;
  hourOfDay: number;
  revenue: number;
  orderCount: number;
}

export class BranchComparisonDto {
  branchName?: string;
  comparisonDate: string;
  revenue: number;
  expenses: number;
  netProfit: number;
  orderCount: number;
  customerCount: number;
}
