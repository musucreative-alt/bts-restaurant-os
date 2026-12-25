import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request } from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('payments')
@ApiBearerAuth()
@Controller('api/v1/payments')
@UseGuards(RolesGuard, PermissionsGuard)
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  @Post('create-order')
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter', 'customer')
  @Permissions('payments:write')
  createOrder(@Body() dto: CreatePaymentDto, @Req() req: Request) {
    return this.service.createOrder(dto, req.user);
  }

  @Post('webhooks/razorpay')
  razorpayWebhook(@Req() req: Request) {
    return this.service.handleRazorpayWebhook(req);
  }

  @Post('webhooks/cashfree')
  cashfreeWebhook(@Req() req: Request) {
    return this.service.handleCashfreeWebhook(req);
  }

  @Get()
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('payments:read')
  list(@Query('orderId') orderId?: string) {
    return this.service.list(orderId);
  }
}
