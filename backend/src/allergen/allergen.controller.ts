import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AllergenService } from './allergen.service';
import { AllergenDto, DietaryDto, CourseDto } from './allergen.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('allergen')
@ApiBearerAuth()
@Controller('api/v1/allergen')
@UseGuards(RolesGuard, PermissionsGuard)
export class AllergenController {
  constructor(private readonly service: AllergenService) {}

  @Post('allergen')
  @Roles('admin', 'owner', 'manager')
  @Permissions('menu:write')
  setAllergen(@Body() dto: AllergenDto) {
    return this.service.setAllergen(dto);
  }

  @Get('allergen/:menuItemId')
  @Roles('admin', 'owner', 'manager', 'waiter', 'kitchen')
  @Permissions('menu:read')
  getAllergens(@Param('menuItemId') menuItemId: string) {
    return this.service.getAllergensForItem(menuItemId);
  }

  @Post('dietary')
  @Roles('admin', 'owner', 'manager')
  @Permissions('menu:write')
  setDietary(@Body() dto: DietaryDto) {
    return this.service.setDietary(dto);
  }

  @Get('dietary/:menuItemId')
  @Roles('admin', 'owner', 'manager', 'waiter', 'kitchen')
  @Permissions('menu:read')
  getDietary(@Param('menuItemId') menuItemId: string) {
    return this.service.getDietaryForItem(menuItemId);
  }

  @Post('course')
  @Roles('admin', 'owner', 'manager')
  @Permissions('menu:write')
  setCourse(@Body() dto: CourseDto) {
    return this.service.setCourse(dto);
  }

  @Get('menu-by-course')
  @Roles('admin', 'owner', 'manager', 'waiter', 'kitchen')
  @Permissions('menu:read')
  menuByCourse(@Query('branchId') branchId: string) {
    return this.service.getMenuByCourse(branchId);
  }

  @Post('check-allergens')
  @Roles('admin', 'owner', 'manager', 'waiter', 'kitchen')
  @Permissions('menu:read')
  checkAllergens(@Body() dto: { menuItemIds: string[] }) {
    return this.service.checkAllergens(dto.menuItemIds);
  }
}
