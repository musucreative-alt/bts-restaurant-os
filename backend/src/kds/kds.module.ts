import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KdsController } from './kds.controller';
import { KdsService } from './kds.service';
import { KitchenStation } from './entities/kitchen-station.entity';
import { KdsTicketItem } from './entities/kds-ticket-item.entity';
import { KdsNotification } from './entities/kds-notification.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([KitchenStation, KdsTicketItem, KdsNotification]),
  ],
  controllers: [KdsController],
  providers: [KdsService],
  exports: [KdsService],
})
export class KdsModule {}
