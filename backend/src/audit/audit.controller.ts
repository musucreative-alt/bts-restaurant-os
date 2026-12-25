import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../rbac/roles.guard';
import { UserRole } from '../entities/user.entity';
import { AuditService } from './audit.service';

export class AuditQueryDto {
  module?: string;
  entityId?: string;
  actorId?: string;
  restaurantId?: string;
  branchId?: string;
  from?: string;
  to?: string;
  limit?: number;
}

@Controller('api/v1/audit')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN, UserRole.RESTAURANT_OWNER, UserRole.ACCOUNTANT)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  async list(@Query() filters: AuditQueryDto) {
    return this.audit.list(filters);
  }
}
