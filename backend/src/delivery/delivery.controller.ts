import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { DeliveryService } from './delivery.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('delivery')
@ApiBearerAuth()
@Controller('api/v1/delivery')
@UseGuards(RolesGuard, PermissionsGuard)
export class DeliveryController {
  constructor(private readonly service: DeliveryService) {}

  @Get('zones')
  @Roles('admin', 'owner', 'manager', 'accountant', 'cashier', 'waiter', 'delivery_staff', 'customer')
  @Permissions('delivery:read')
  listZones(@Query('branchId') branchId?: string) {
    return this.service.listZones(branchId);
  }

  @Post('zones')
  @Roles('admin', 'owner', 'manager')
  @Permissions('delivery:write')
  createZone(@Body() dto: any) {
    return this.service.createZone(dto);
  }

  @Get('my-deliveries')
  @Roles('admin', 'owner', 'manager', 'delivery_staff')
  @Permissions('delivery:read')
  myDeliveries() {
    return this.service.myDeliveries(undefined as any);
  }
}
