import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { RestaurantsService } from './restaurants.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../rbac/roles.guard';
import { Tenant, TenantClaims } from '../tenant/decorators/tenant.decorator';
import { TenantGuard } from '../tenant/tenant.guard';
import { UserRole } from '../entities/user.entity';
import { RestaurantDto } from './dto/restaurant.dto';

@Controller('api/v1/restaurants')
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
export class RestaurantsController {
  constructor(private readonly restaurants: RestaurantsService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  async list(@Tenant() tenant: TenantClaims) {
    return this.restaurants.list(tenant);
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  async get(@Tenant() tenant: TenantClaims, @Param('id') id: string) {
    return this.restaurants.getByTenant(tenant, id);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  async create(@Tenant() tenant: TenantClaims, @Body() dto: RestaurantDto) {
    return this.restaurants.create(tenant, dto);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  async update(
    @Tenant() tenant: TenantClaims,
    @Param('id') id: string,
    @Body() dto: RestaurantDto,
  ) {
    return this.restaurants.updateByTenant(tenant, id, dto);
  }
}
