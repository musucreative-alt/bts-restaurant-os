import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VipService } from './vip.service';
import { VipController } from './vip.controller';
import { VipGuest } from '../entities/vip.entities';
import { TableTurnover } from '../entities/vip.entities';
import { TastingMenu } from '../entities/vip.entities';
import { TastingMenuItem } from '../entities/vip.entities';
import { MenuItem } from '../entities/menuItem.entity';

@Module({
  imports: [TypeOrmModule.forFeature([VipGuest, TableTurnover, TastingMenu, TastingMenuItem, MenuItem])],
  controllers: [VipController],
  providers: [VipService],
  exports: [VipService],
})
export class VipModule {}
