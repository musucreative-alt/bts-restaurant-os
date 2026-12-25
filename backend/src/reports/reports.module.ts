import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  SalesDailyWeeklyMonthly,
  SalesByItem,
  SalesByCategory,
  SalesByEmployee,
  SalesByPaymentMethod,
  ItemMovementReport,
  InventoryValuation,
  FoodCostWastage,
  ExpensesProfitability,
  HourlySalesTrend,
  BranchComparison,
} from './entities/reports.entities';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SalesDailyWeeklyMonthly,
      SalesByItem,
      SalesByCategory,
      SalesByEmployee,
      SalesByPaymentMethod,
      ItemMovementReport,
      InventoryValuation,
      FoodCostWastage,
      ExpensesProfitability,
      HourlySalesTrend,
      BranchComparison,
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
