import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { CreateOrderDto } from './dto/create-order.dto';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('api/v1/orders')
@UseGuards(RolesGuard, PermissionsGuard)
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @Post()
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter', 'customer')
  @Permissions('orders:write')
  create(
    @Body() dto: CreateOrderDto,
    @Query('cartId') cartId: string,
    @Query('userId') userId?: string,
  ) {
    return this.service.create(dto, cartId, userId);
  }

  @Get()
  @Roles('admin', 'owner', 'manager', 'accountant', 'cashier', 'waiter', 'delivery_staff', 'customer')
  @Permissions('orders:read')
  list(
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
  ) {
    // user is injected by tenant middleware / auth guard
    return this.service.list(
      { branchId, status: status as any },
      undefined as any,
    );
  }

  @Get(':id')
  @Roles('admin', 'owner', 'manager', 'accountant', 'cashier', 'waiter', 'delivery_staff', 'customer')
  @Permissions('orders:read')
  findOne(@Query('id') id: string) {
    return this.service.findOne(id, undefined as any);
  }

  @Get('track/:orderNumber')
  @Roles('admin', 'owner', 'manager', 'accountant', 'cashier', 'waiter', 'delivery_staff', 'customer')
  @Permissions('orders:read')
  track(@Query('orderNumber') orderNumber: string) {
    return this.service.track(orderNumber);
  }

  @Post(':id/accept')
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter')
  @Permissions('orders:write')
  accept(@Query('id') id: string) {
    return this.service.accept(id, undefined as any);
  }

  @Post(':id/reject')
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter')
  @Permissions('orders:write')
  reject(@Query('id') id: string, @Body() body: { reason?: string }) {
    return this.service.reject(id, undefined as any, body?.reason ?? '');
  }

  @Patch(':id/status')
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter', 'delivery_staff')
  @Permissions('orders:write')
  updateStatus(@Query('id') id: string, @Body() body: { status: string }) {
    return this.service.updateStatus(id, undefined as any, { status: body.status as any });
  }

  @Post(':id/assign-delivery')
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter')
  @Permissions('orders:write')
  assignDelivery(@Query('id') id: string, @Body() body: { deliveryPartnerId: string }) {
    return this.service.assignDeliveryPartner(id, undefined as any, body);
  }
}
