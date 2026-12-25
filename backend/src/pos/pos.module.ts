import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { forwardRef } from '@nestjs/common';
import { PosController } from './pos.controller';
import { PosService } from './pos.service';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { Payment } from './entities/payment.entity';
import { Coupon } from './entities/coupon.entity';
import { CashDrawerSession } from './entities/cash-drawer-session.entity';
import { CashDrawerEvent } from './entities/cash-drawer-event.entity';
import { OfflineSync } from './entities/offline-sync.entity';
import { Table } from '../tables/entities/table.entity';
import { KdsModule } from '../kds/kds.module';
import { PrintingModule } from '../printing/printing.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      Payment,
      Coupon,
      CashDrawerSession,
      CashDrawerEvent,
      OfflineSync,
      Table,
    ]),
    forwardRef(() => KdsModule),
    forwardRef(() => PrintingModule),
  ],
  controllers: [PosController],
  providers: [PosService],
  exports: [PosService],
})
export class PosModule {}
