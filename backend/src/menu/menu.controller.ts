import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { MenuService } from './menu.service';
import { CreateCategoryDto, CreateItemDto } from './menu.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../entities/user.entity';

@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get('categories')
  categories(@Query('branchId') branchId?: string) {
    return this.menuService.findCategories(branchId);
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  createCategory(@Body() dto: CreateCategoryDto, @Query('branchId') branchId: string) {
    if (!branchId) throw new BadRequestException('branchId is required');
    return this.menuService.createCategory(dto, branchId);
  }

  @Get('items')
  items(@Query('branchId') branchId?: string, @Query('categoryId') categoryId?: string) {
    return this.menuService.findItems(branchId, categoryId);
  }

  @Get('items/:id')
  item(@Param('id') id: string) {
    return this.menuService.findOneItem(id);
  }

  @Post('items')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  createItem(@Body() dto: CreateItemDto, @Query('branchId') branchId: string) {
    if (!branchId) throw new BadRequestException('branchId is required');
    return this.menuService.createItem(dto, branchId);
  }
}
