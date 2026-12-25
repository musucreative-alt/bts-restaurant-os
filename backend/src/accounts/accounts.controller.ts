import {
  Controller,
  Get,
  Post,
  Patch,
  Query,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PaginationDto } from '../common/dto/pagination.dto';
import { AccountsService } from './accounts.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('accounts')
@ApiBearerAuth()
@Controller('api/v1/accounts')
@UseGuards(RolesGuard, PermissionsGuard)
export class AccountsController {
  constructor(private readonly service: AccountsService) {}

  // Daily Sales Summary
  @Get('daily-sales')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getDailySales(@Query() query: PaginationDto) {
    return this.service.getDailySales(query);
  }

  @Post('daily-sales')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createDailySales(@Body() dto: any) {
    return this.service.createDailySales(dto);
  }

  // Cash & Bank Transactions
  @Get('cash-bank')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getCashBank(@Query() query: PaginationDto) {
    return this.service.getCashBank(query);
  }

  @Post('cash-bank')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createCashBank(@Body() dto: any) {
    return this.service.createCashBank(dto);
  }

  // Expense Categories
  @Get('expense-categories')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getExpenseCategories(@Query() query: PaginationDto) {
    return this.service.getExpenseCategories(query);
  }

  @Post('expense-categories')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createExpenseCategory(@Body() dto: any) {
    return this.service.createExpenseCategory(dto);
  }

  // Expenses
  @Get('expenses')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getExpenses(@Query() query: PaginationDto) {
    return this.service.getExpenses(query);
  }

  @Post('expenses')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createExpense(@Body() dto: any) {
    return this.service.createExpense(dto);
  }

  // Cash In/Out
  @Get('cash-in-out')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getCashInOut(@Query() query: PaginationDto) {
    return this.service.getCashInOut(query);
  }

  @Post('cash-in-out')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createCashInOut(@Body() dto: any) {
    return this.service.createCashInOut(dto);
  }

  // Payment Reconciliation
  @Get('payment-reconciliation')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getPaymentReconciliation(@Query() query: PaginationDto) {
    return this.service.getPaymentReconciliation(query);
  }

  @Post('payment-reconciliation')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createPaymentReconciliation(@Body() dto: any) {
    return this.service.createPaymentReconciliation(dto);
  }

  // Tax Reports
  @Get('tax-reports')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getTaxReports(@Query() query: PaginationDto) {
    return this.service.getTaxReports(query);
  }

  @Post('tax-reports')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createTaxReport(@Body() dto: any) {
    return this.service.createTaxReport(dto);
  }

  @Patch('tax-reports/:id/file')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  fileTaxReport(@Param('id') id: string) {
    return this.service.fileTaxReport(id);
  }

  // Purchase Summaries
  @Get('purchase-summaries')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getPurchaseSummaries(@Query() query: PaginationDto) {
    return this.service.getPurchaseSummaries(query);
  }

  @Post('purchase-summaries')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createPurchaseSummary(@Body() dto: any) {
    return this.service.createPurchaseSummary(dto);
  }

  // Sales Summaries
  @Get('sales-summaries')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getSalesSummaries(@Query() query: PaginationDto) {
    return this.service.getSalesSummaries(query);
  }

  @Post('sales-summaries')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createSalesSummary(@Body() dto: any) {
    return this.service.createSalesSummary(dto);
  }

  // Profit & Loss
  @Get('profit-loss')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getProfitAndLoss(@Query() query: PaginationDto) {
    return this.service.getProfitAndLoss(query);
  }

  @Post('profit-loss')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createProfitAndLoss(@Body() dto: any) {
    return this.service.createProfitAndLoss(dto);
  }

  // Shift Closing
  @Get('shift-closings')
  @Roles('admin', 'accountant', 'owner', 'cashier')
  @Permissions('reports:read')
  getShiftClosings(@Query() query: PaginationDto) {
    return this.service.getShiftClosings(query);
  }

  @Post('shift-closings')
  @Roles('admin', 'accountant', 'owner', 'cashier')
  @Permissions('reports:write')
  createShiftClosing(@Body() dto: any) {
    return this.service.createShiftClosing(dto);
  }

  @Patch('shift-closings/:id/close')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  closeShift(@Param('id') id: string) {
    return this.service.closeShift(id);
  }

  // Cashier Reconciliation
  @Get('cashier-reconciliations')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getCashierReconciliations(@Query() query: PaginationDto) {
    return this.service.getCashierReconciliations(query);
  }

  @Post('cashier-reconciliations')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createCashierReconciliation(@Body() dto: any) {
    return this.service.createCashierReconciliation(dto);
  }

  @Patch('cashier-reconciliations/:id/approve')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  approveCashierReconciliation(@Param('id') id: string) {
    return this.service.approveCashierReconciliation(id);
  }

  // Supplier Balances
  @Get('supplier-balances')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:read')
  getSupplierBalances(@Query() query: PaginationDto) {
    return this.service.getSupplierBalances(query);
  }

  @Post('supplier-balances')
  @Roles('admin', 'accountant', 'owner')
  @Permissions('reports:write')
  createSupplierBalance(@Body() dto: any) {
    return this.service.createSupplierBalance(dto);
  }
}
