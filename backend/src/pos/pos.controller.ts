import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PosService } from './pos.service';
import { CreateOrderDto } from './dtos/create-order.dto';
import { AddItemDto } from './dtos/add-item.dto';
import {
  ApplyDiscountDto,
  ApplyCouponDto,
  SetComplimentaryDto,
  CreatePaymentDto,
  HoldResumeOrderDto,
  ReprintReceiptDto,
  VoidOrderDto,
  RefundPaymentDto,
  OpenCashDrawerDto,
  CloseCashDrawerSessionDto,
} from './dtos/payment.dto';
import { computeGst } from '../common/utils/gst';

@Controller('pos')
export class PosController {
  constructor(private readonly pos: PosService) {}

  @Post('orders')
  createOrder(@Body() dto: CreateOrderDto) {
    return this.pos.createOrder(dto);
  }

  @Get('orders')
  listOrders(
    @Query('status') status?: string,
    @Query('tableId') tableId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.pos.listOrders({
      status,
      tableId,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
  }

  @Get('orders/:id')
  getOrder(@Param('id') id: string) {
    return this.pos.getOrder(id);
  }

  @Post('orders/:id/items')
  addItems(@Param('id') id: string, @Body() body: AddItemDto) {
    return this.pos.addItems({ ...body, orderId: id });
  }

  @Post('orders/:id/discount')
  applyDiscount(@Param('id') id: string, @Body() dto: ApplyDiscountDto) {
    return this.pos.applyDiscount({ ...dto, orderId: id });
  }

  @Post('orders/:id/coupon')
  applyCoupon(@Param('id') id: string, @Body() dto: ApplyCouponDto) {
    return this.pos.applyCoupon({ ...dto, orderId: id });
  }

  @Post('orders/:id/complimentary')
  setComplimentary(@Param('id') id: string, @Body() dto: SetComplimentaryDto) {
    return this.pos.setComplimentary({ ...dto, orderId: id });
  }

  @Post('orders/:id/payments')
  addPayment(@Param('id') id: string, @Body() dto: CreatePaymentDto) {
    return this.pos.addPayment({ ...dto, orderId: id });
  }

  @Post('orders/:id/split')
  splitBill(@Param('id') id: string, @Body() body: { splits: any[] }) {
    return this.pos.splitBill(id, body);
  }

  @Post('orders/:id/hold')
  holdOrder(@Param('id') id: string) {
    return this.pos.holdOrder({ orderId: id });
  }

  @Post('orders/:id/resume')
  resumeOrder(@Param('id') id: string) {
    return this.pos.resumeOrder({ orderId: id });
  }

  @Post('orders/reprint')
  reprintReceipt(@Body() dto: ReprintReceiptDto) {
    return this.pos.reprintReceipt(dto);
  }

  @Post('orders/:id/void')
  @UseGuards(RolesGuard)
  @Roles('manager', 'admin')
  voidOrder(@Param('id') id: string, @Body() dto: VoidOrderDto) {
    return this.pos.voidOrder({ ...dto, orderId: id });
  }

  @Post('payments/:id/refund')
  @UseGuards(RolesGuard)
  @Roles('manager', 'admin')
  refundPayment(@Param('id') id: string, @Body() dto: RefundPaymentDto) {
    return this.pos.refundPayment({ ...dto, paymentId: id });
  }

  @Post('cash-drawer/open')
  openCashDrawer(@Body() dto: OpenCashDrawerDto) {
    return this.pos.openCashDrawer(dto);
  }

  @Post('cash-drawer/sessions/:id/close')
  closeCashDrawerSession(@Param('id') id: string, @Body() dto: CloseCashDrawerSessionDto) {
    return this.pos.closeCashDrawerSession({ ...dto, sessionId: id });
  }

  @Get('tax/calculate')
  calculateTax(
    @Query('taxable') taxable: string,
    @Query('rate') rate: string,
    @Query('mode') mode: 'intra' | 'inter' = 'intra',
  ) {
    const t = Number(taxable);
    const r = Number(rate);
    if (!Number.isFinite(t) || !Number.isFinite(r)) {
      throw new BadRequestException('taxable and rate are required');
    }
    return computeGst(t, r, mode);
  }
}
