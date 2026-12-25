import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  BadRequestException,
} from '@nestjs/common';
import { PurchasingService } from './purchasing.service';
import {
  CreateSupplierDto,
  CreateRequisitionDto,
  CreatePurchaseOrderDto,
  ReceivePurchaseOrderDto,
  CreateInvoiceDto,
  RecordPaymentDto,
} from './purchasing.service';

@Controller('purchasing')
export class PurchasingController {
  constructor(private readonly purchasing: PurchasingService) {}

  @Post('suppliers')
  createSupplier(@Body() dto: CreateSupplierDto) {
    return this.purchasing.createSupplier(dto);
  }

  @Get('suppliers')
  listSuppliers() {
    return this.purchasing.listSuppliers();
  }

  @Get('suppliers/:id/report')
  supplierReport(@Param('id') id: string) {
    return this.purchasing.supplierReport(id);
  }

  @Get('suppliers/:id/price-history')
  priceHistory(@Param('id') supplierId: string, @Query('ingredientId') ingredientId: string) {
    return this.purchasing.priceHistory(ingredientId, supplierId);
  }

  @Post('requisitions')
  createRequisition(@Body() dto: CreateRequisitionDto) {
    return this.purchasing.createRequisition(dto);
  }

  @Post('requisitions/:id/approve')
  approveRequisition(@Param('id') id: string, @Body() body: { approvedBy: string }) {
    return this.purchasing.approveRequisition(id, body.approvedBy);
  }

  @Post('orders')
  createPurchaseOrder(@Body() dto: CreatePurchaseOrderDto) {
    return this.purchasing.createPurchaseOrder(dto);
  }

  @Post('orders/:id/receive')
  receivePurchaseOrder(@Param('id') id: string, @Body() received: ReceivePurchaseOrderDto) {
    return this.purchasing.receivePurchaseOrder(id, received);
  }

  @Post('invoices')
  createInvoice(@Body() dto: CreateInvoiceDto) {
    return this.purchasing.createInvoice(dto);
  }

  @Post('payments')
  recordPayment(@Body() dto: RecordPaymentDto) {
    return this.purchasing.recordPayment(dto);
  }

  @Get('suppliers/:id/outstanding-balance')
  outstandingBalance(@Param('id') id: string) {
    return this.purchasing.outstandingBalance(id);
  }
}
