import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../rbac/roles.guard';
import { Tenant, TenantClaims } from '../tenant/decorators/tenant.decorator';
import { TenantGuard } from '../tenant/tenant.guard';
import { UserRole } from '../entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('api/v1/users')
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.RESTAURANT_OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.ACCOUNTANT,
  )
  async list(@Tenant() tenant: TenantClaims) {
    return this.users.listByTenant(tenant);
  }

  @Get(':id')
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.RESTAURANT_OWNER,
    UserRole.BRANCH_MANAGER,
    UserRole.ACCOUNTANT,
  )
  async get(@Tenant() tenant: TenantClaims, @Param('id') id: string) {
    return this.users.getByTenant(tenant, id);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER)
  async create(
    @Tenant() tenant: TenantClaims,
    @Body() dto: CreateUserDto,
  ) {
    return this.users.create({
      ...dto,
      restaurantId: dto.restaurantId ?? (tenant.restaurantId ?? undefined),
    });
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.BRANCH_MANAGER)
  async update(
    @Tenant() tenant: TenantClaims,
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.users.updateByTenant(tenant, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN)
  async remove(@Param('id') id: string) {
    return this.users.softDelete(id);
  }
}
