import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  DailySalesSummary,
  CashBankTransaction,
  ExpenseCategory,
  Expense,
  CashInOut,
  PaymentReconciliation,
  TaxReport,
  PurchaseSummary,
  SalesSummary,
  ProfitAndLoss,
  ShiftClosing,
  CashierReconciliation,
  SupplierBalance,
} from './entities/accounts.entities';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DailySalesSummary,
      CashBankTransaction,
      ExpenseCategory,
      Expense,
      CashInOut,
      PaymentReconciliation,
      TaxReport,
      PurchaseSummary,
      SalesSummary,
      ProfitAndLoss,
      ShiftClosing,
      CashierReconciliation,
      SupplierBalance,
    ]),
  ],
  controllers: [AccountsController],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
