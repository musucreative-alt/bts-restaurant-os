import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { WineService } from './wine.service';
import { CreateWineDto, UpdateWineDto } from './wine.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('wine')
@ApiBearerAuth()
@Controller('api/v1/wine')
@UseGuards(RolesGuard, PermissionsGuard)
export class WineController {
  constructor(private readonly service: WineService) {}

  @Post()
  @Roles('admin', 'owner', 'manager')
  @Permissions('wine:write')
  create(@Body() dto: CreateWineDto) {
    return this.service.create(dto);
  }

  @Get()
  @Roles('admin', 'owner', 'manager', 'waiter', 'somelier')
  @Permissions('wine:read')
  findAll(@Query('branchId') branchId: string) {
    return this.service.findAll(branchId);
  }

  @Get(':id')
  @Roles('admin', 'owner', 'manager', 'waiter', 'somelier')
  @Permissions('wine:read')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles('admin', 'owner', 'manager')
  @Permissions('wine:write')
  update(@Param('id') id: string, @Body() dto: UpdateWineDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin', 'owner')
  @Permissions('wine:write')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Post(':id/stock')
  @Roles('admin', 'owner', 'manager')
  @Permissions('wine:write')
  adjustStock(@Param('id') id: string, @Body() dto: { quantityChange: number }) {
    return this.service.adjustStock(id, dto.quantityChange);
  }

  @Get('sommelier-picks')
  @Roles('admin', 'owner', 'manager', 'waiter', 'somelier')
  @Permissions('wine:read')
  sommelierPicks(@Query('branchId') branchId: string) {
    return this.service.getSommelierPicks(branchId);
  }

  @Get('low-stock')
  @Roles('admin', 'owner', 'manager')
  @Permissions('wine:read')
  lowStock(@Query('branchId') branchId: string) {
    return this.service.getLowStock(branchId);
  }

  @Get('pairing')
  @Roles('admin', 'owner', 'manager', 'waiter', 'somelier')
  @Permissions('wine:read')
  pairing(@Query('branchId') branchId: string, @Query('dishType') dishType: string) {
    return this.service.pairWineWithDish(branchId, dishType);
  }
}
