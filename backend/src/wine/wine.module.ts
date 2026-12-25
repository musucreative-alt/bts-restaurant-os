import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WineService } from './wine.service';
import { WineController } from './wine.controller';
import { Wine } from '../entities/wine.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Wine])],
  controllers: [WineController],
  providers: [WineService],
  exports: [WineService],
})
export class WineModule {}
