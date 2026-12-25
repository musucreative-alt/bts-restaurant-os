import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { VipService } from './vip.service';
import { VipGuestDto, TastingMenuDto } from './vip.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('vip')
@ApiBearerAuth()
@Controller('api/v1/vip')
@UseGuards(RolesGuard, PermissionsGuard)
export class VipController {
  constructor(private readonly service: VipService) {}

  @Post()
  @Roles('admin', 'owner', 'manager')
  @Permissions('vip:write')
  create(@Body() dto: VipGuestDto) {
    return this.service.create(dto);
  }

  @Get()
  @Roles('admin', 'owner', 'manager', 'waiter')
  @Permissions('vip:read')
  findAll(@Query('branchId') branchId: string) {
    return this.service.findAll(branchId);
  }

  @Get(':id')
  @Roles('admin', 'owner', 'manager', 'waiter')
  @Permissions('vip:read')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post('spend/:id')
  @Roles('admin', 'owner', 'manager', 'cashier')
  @Permissions('vip:write')
  updateSpend(@Param('id') id: string, @Body() dto: { amount: number }) {
    return this.service.updateSpend(id, dto.amount);
  }

  @Post('turnover')
  @Roles('admin', 'owner', 'manager', 'waiter')
  @Permissions('vip:write')
  recordTurnover(@Body() dto: {
    branchId: string; tableId: string; covers: number; revenue: number; durationMinutes: number; waiterId?: string;
  }) {
    return this.service.recordTurnover(dto.branchId, dto.tableId, dto.covers, dto.revenue, dto.durationMinutes, dto.waiterId);
  }

  @Get('turnover')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('vip:read')
  turnoverReport(
    @Query('branchId') branchId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.service.getTurnoverReport(branchId, from ? new Date(from) : undefined, to ? new Date(to) : undefined);
  }

  @Post('tasting-menu')
  @Roles('admin', 'owner', 'manager')
  @Permissions('vip:write')
  createTastingMenu(@Body() dto: TastingMenuDto) {
    return this.service.createTastingMenu(dto);
  }

  @Get('tasting-menu')
  @Roles('admin', 'owner', 'manager', 'waiter')
  @Permissions('vip:read')
  getTastingMenus(@Query('branchId') branchId: string) {
    return this.service.getTastingMenus(branchId);
  }

  @Get('by-tier')
  @Roles('admin', 'owner', 'manager')
  @Permissions('vip:read')
  byTier(@Query('branchId') branchId: string, @Query('tier') tier: string) {
    return this.service.getVipByTier(branchId, tier as any);
  }
}
