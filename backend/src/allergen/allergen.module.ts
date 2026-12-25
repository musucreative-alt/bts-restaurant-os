import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AllergenService } from './allergen.service';
import { AllergenController } from './allergen.controller';
import { MenuAllergen } from '../entities/high-end.entities';
import { MenuDietary } from '../entities/high-end.entities';
import { MenuItemCourse } from '../entities/high-end.entities';
import { MenuItem } from '../entities/menuItem.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MenuAllergen, MenuDietary, MenuItemCourse, MenuItem])],
  controllers: [AllergenController],
  providers: [AllergenService],
  exports: [AllergenService],
})
export class AllergenModule {}
