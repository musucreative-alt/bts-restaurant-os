import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { InvoicesService } from './invoices.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('invoices')
@ApiBearerAuth()
@Controller('api/v1/invoices')
@UseGuards(RolesGuard, PermissionsGuard)
export class InvoicesController {
  constructor(private readonly service: InvoicesService) {}

  @Get('settings')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('invoices:read')
  getSettings() {
    return this.service.getSettings();
  }

  @Post('settings')
  @Roles('admin', 'owner')
  @Permissions('invoices:write')
  updateSettings(@Body() dto: any) {
    return this.service.updateSettings(dto);
  }

  @Post('generate/:orderId')
  @Roles('admin', 'owner', 'manager', 'accountant', 'cashier')
  @Permissions('invoices:write')
  generate(@Param('orderId') orderId: string) {
    return this.service.generateInvoice(orderId);
  }

  @Get(':orderId')
  @Roles('admin', 'owner', 'manager', 'accountant', 'cashier')
  @Permissions('invoices:read')
  getInvoice(@Param('orderId') orderId: string) {
    return this.service.getInvoice(orderId);
  }

  @Get(':orderId/pdf')
  @Roles('admin', 'owner', 'manager', 'accountant', 'cashier')
  @Permissions('invoices:read')
  getInvoicePdf(@Param('orderId') orderId: string) {
    return this.service.getInvoicePdf(orderId);
  }
}
