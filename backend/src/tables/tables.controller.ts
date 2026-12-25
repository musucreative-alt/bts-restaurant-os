import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { TablesService } from './tables.service';
import { TableStatus } from '../common/enums/table-status.enum';
import {
  CreateTableDto,
  UpdateTableDto,
  AssignWaiterDto,
  MergeTablesDto,
  SplitTableDto,
  TransferOrderDto,
  CreateReservationDto,
} from './dtos/table.dto';

@Controller('tables')
export class TablesController {
  constructor(private readonly tables: TablesService) {}

  @Get('floor-plan')
  getFloorPlan(@Query('planId') planId?: string) {
    return this.tables.getFloorPlan(planId);
  }

  @Get()
  listTables(
    @Query('status') status?: string,
    @Query('floorPlanId') floorPlanId?: string,
    @Query('waiterId') waiterId?: string,
  ) {
    return this.tables.listTables({ status, floorPlanId, waiterId });
  }

  @Post()
  createTable(@Body() dto: CreateTableDto) {
    return this.tables.createTable(dto);
  }

  @Patch(':id')
  updateTable(@Param('id') id: string, @Body() dto: UpdateTableDto) {
    return this.tables.updateTable(id, dto);
  }

  @Post(':id/status')
  setTableStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.tables.setTableStatus(id, body.status as TableStatus);
  }

  @Post(':id/waiter')
  assignWaiter(@Param('id') id: string, @Body() dto: AssignWaiterDto) {
    return this.tables.assignWaiter(id, dto);
  }

  @Post('merge')
  mergeTables(@Body() dto: MergeTablesDto) {
    return this.tables.mergeTables(dto);
  }

  @Post('split')
  splitTable(@Body() dto: SplitTableDto) {
    return this.tables.splitTable(dto);
  }

  @Post('transfer')
  transferOrder(@Body() dto: TransferOrderDto) {
    return this.tables.transferOrder(dto);
  }

  @Post('reservations')
  createReservation(@Body() dto: CreateReservationDto) {
    return this.tables.createReservation(dto);
  }

  @Post('reservations/:id/seat')
  seatReservation(@Param('id') id: string) {
    return this.tables.seatReservation(id);
  }

  @Post('reservations/:id/cancel')
  cancelReservation(@Param('id') id: string) {
    return this.tables.cancelReservation(id);
  }
}
