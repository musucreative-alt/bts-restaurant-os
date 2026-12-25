import { PaymentStatus, TxnType } from '../entities/accounts.entities';

export class DailySalesSummaryDto {
  businessDate: string;
  totalSales: number;
  totalTax: number;
  totalDiscount: number;
  orderCount: number;
  averageOrderValue: number;
  paymentMethodBreakdown?: Record<string, number>;
  cgstSgstIgstBreakdown?: Record<string, number>;
}

export class CashBankTransactionDto {
  transactionNumber: string;
  type: TxnType;
  amount: number;
  paymentMethod?: string;
  reference?: string;
  description?: string;
  status: PaymentStatus;
  transactionDate: string;
  bankAccountId?: string;
  counterpartyId?: string;
}

export class ExpenseCategoryDto {
  name: string;
  description?: string;
  isActive?: boolean;
  isTaxDeductible?: boolean;
}

export class ExpenseDto {
  expenseNumber: string;
  categoryId: string;
  amount: number;
  vendor?: string;
  description?: string;
  expenseDate: string;
  status?: string;
  receiptUrl?: string;
}

export class CashInOutDto {
  referenceNumber: string;
  type: 'CASH_IN' | 'CASH_OUT';
  amount: number;
  reason?: string;
  transactionDate: string;
  cashierId?: string;
  shiftId?: string;
}

export class PaymentReconciliationDto {
  reconciliationNumber: string;
  reconciliationDate: string;
  expectedAmount: number;
  actualAmount: number;
  notes?: string;
}

export class TaxReportDto {
  reportNumber: string;
  gstType: 'CGST' | 'SGST' | 'IGST' | 'UTGST';
  periodStart: string;
  periodEnd: string;
  taxableAmount: number;
  taxRate: number;
  taxAmount: number;
  inputTaxCredit: number;
  netTaxPayable: number;
  gstnNumber?: string;
  filingReference?: string;
}

export class PurchaseSummaryDto {
  purchaseNumber: string;
  purchaseDate: string;
  supplierId: string;
  supplierName?: string;
  subtotal: number;
  taxAmount: number;
  discount: number;
  total: number;
  status?: string;
  amountPaid: number;
}

export class SalesSummaryDto {
  saleNumber: string;
  saleDate: string;
  employeeId?: string;
  subtotal: number;
  taxAmount: number;
  discount: number;
  total: number;
  paymentMethod?: string;
  itemCount: number;
}

export class ProfitAndLossDto {
  reportNumber: string;
  periodStart: string;
  periodEnd: string;
  totalRevenue: number;
  cogs: number;
  grossProfit: number;
  operatingExpenses: number;
  netProfit: number;
  netProfitMargin: number;
  breakdown?: Record<string, any>;
}

export class ShiftClosingDto {
  shiftNumber: string;
  shiftDate: string;
  cashierId: string;
  cashierName?: string;
  openingCash: number;
  cashIn: number;
  cashOut: number;
  expectedCash: number;
  actualCash: number;
  variance: number;
  cardSales: number;
  upiSales: number;
  cashSales: number;
  transactionCount: number;
  status?: string;
  notes?: string;
}

export class CashierReconciliationDto {
  reconciliationNumber: string;
  reconciliationDate: string;
  cashierId: string;
  cashierName?: string;
  expectedAmount: number;
  actualAmount: number;
  variance: number;
  notes?: string;
}

export class SupplierBalanceDto {
  supplierId: string;
  supplierName?: string;
  totalPurchases: number;
  totalPaid: number;
  outstandingBalance: number;
  lastTransactionDate?: string;
  notes?: string;
}
