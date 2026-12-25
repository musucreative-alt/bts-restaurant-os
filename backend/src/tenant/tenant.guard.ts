import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { TenantClaims } from './decorators/tenant.decorator';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest() as {
      tenant?: TenantClaims;
      params?: Record<string, string>;
      body?: Record<string, string>;
      query?: Record<string, string>;
    };
    const tenant = request.tenant;
    if (!tenant) {
      throw new UnauthorizedException('No tenant context');
    }

    const targetRestaurantId =
      request.params?.restaurantId ??
      request.body?.restaurantId ??
      request.query?.restaurantId;
    const targetBranchId =
      request.params?.branchId ??
      request.body?.branchId ??
      request.query?.branchId;

    if (targetRestaurantId && tenant.restaurantId && targetRestaurantId !== tenant.restaurantId) {
      throw new ForbiddenException('Restaurant not in scope');
    }

    if (targetBranchId && tenant.role !== 'SUPER_ADMIN') {
      if (tenant.role === 'RESTAURANT_OWNER') {
        if (!tenant.restaurantId) throw new ForbiddenException('Branch not permitted');
        return true;
      }
      if (targetBranchId && !tenant.branchIds.includes(targetBranchId)) {
        throw new ForbiddenException('Branch not permitted');
      }
    }

    return true;
  }
}
