import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PaginationDto } from '../common/dto/pagination.dto';
import { ReportsService } from './reports.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('api/v1/reports')
@UseGuards(RolesGuard, PermissionsGuard)
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('sales-daily-weekly-monthly')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getSalesDailyWeeklyMonthly(@Query() query: PaginationDto) {
    return this.service.getSalesDailyWeeklyMonthly(query);
  }

  @Post('sales-daily-weekly-monthly')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createSalesDailyWeeklyMonthly(@Body() dto: any) {
    return this.service.createSalesDailyWeeklyMonthly(dto);
  }

  @Get('sales-by-item')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getSalesByItem(@Query() query: PaginationDto) {
    return this.service.getSalesByItem(query);
  }

  @Post('sales-by-item')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createSalesByItem(@Body() dto: any) {
    return this.service.createSalesByItem(dto);
  }

  @Get('sales-by-category')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getSalesByCategory(@Query() query: PaginationDto) {
    return this.service.getSalesByCategory(query);
  }

  @Post('sales-by-category')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createSalesByCategory(@Body() dto: any) {
    return this.service.createSalesByCategory(dto);
  }

  @Get('sales-by-employee')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getSalesByEmployee(@Query() query: PaginationDto) {
    return this.service.getSalesByEmployee(query);
  }

  @Post('sales-by-employee')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createSalesByEmployee(@Body() dto: any) {
    return this.service.createSalesByEmployee(dto);
  }

  @Get('sales-by-payment-method')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getSalesByPaymentMethod(@Query() query: PaginationDto) {
    return this.service.getSalesByPaymentMethod(query);
  }

  @Post('sales-by-payment-method')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createSalesByPaymentMethod(@Body() dto: any) {
    return this.service.createSalesByPaymentMethod(dto);
  }

  @Get('item-movement')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getItemMovement(@Query() query: PaginationDto) {
    return this.service.getItemMovement(query);
  }

  @Post('item-movement')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createItemMovement(@Body() dto: any) {
    return this.service.createItemMovement(dto);
  }

  @Get('inventory-valuation')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getInventoryValuation(@Query() query: PaginationDto) {
    return this.service.getInventoryValuation(query);
  }

  @Post('inventory-valuation')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createInventoryValuation(@Body() dto: any) {
    return this.service.createInventoryValuation(dto);
  }

  @Get('food-cost-wastage')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getFoodCostWastage(@Query() query: PaginationDto) {
    return this.service.getFoodCostWastage(query);
  }

  @Post('food-cost-wastage')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createFoodCostWastage(@Body() dto: any) {
    return this.service.createFoodCostWastage(dto);
  }

  @Get('expenses-profitability')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:read')
  getExpensesProfitability(@Query() query: PaginationDto) {
    return this.service.getExpensesProfitability(query);
  }

  @Post('expenses-profitability')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createExpensesProfitability(@Body() dto: any) {
    return this.service.createExpensesProfitability(dto);
  }

  @Get('hourly-sales-trend')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('reports:read')
  getHourlySalesTrend(@Query() query: PaginationDto) {
    return this.service.getHourlySalesTrend(query);
  }

  @Post('hourly-sales-trend')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createHourlySalesTrend(@Body() dto: any) {
    return this.service.createHourlySalesTrend(dto);
  }

  @Get('branch-comparison')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:read')
  getBranchComparison(@Query() query: PaginationDto) {
    return this.service.getBranchComparison(query);
  }

  @Post('branch-comparison')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('reports:write')
  createBranchComparison(@Body() dto: any) {
    return this.service.createBranchComparison(dto);
  }
}
