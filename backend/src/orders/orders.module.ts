import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/orderItem.entity';
import { User } from '../entities/user.entity';
import { Branch } from '../entities/branch.entity';
import { CartModule } from '../cart/cart.module';
import { WhatsAppModule } from '../whatsapp/whatsapp.module';
import { InventoryModule } from '../inventory/inventory.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, User, Branch]),
    CartModule,
    WhatsAppModule,
    InventoryModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
