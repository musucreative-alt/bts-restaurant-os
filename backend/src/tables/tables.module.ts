import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TablesController } from './tables.controller';
import { TablesService } from './tables.service';
import { Table } from './entities/table.entity';
import { FloorPlan } from './entities/floor-plan.entity';
import { Waiter } from './entities/waiter.entity';
import { Reservation } from './entities/reservation.entity';
import { Order } from '../pos/entities/order.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Table, FloorPlan, Waiter, Reservation, Order]),
  ],
  controllers: [TablesController],
  providers: [TablesService],
  exports: [TablesService],
})
export class TablesModule {}
