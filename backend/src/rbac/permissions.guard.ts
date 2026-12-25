import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from './decorators/permissions.decorator';
import { hasPermission } from './rbac.constants';
import { UserRole as Role } from '../entities/user.entity';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!permissions || permissions.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user as { role?: Role } | undefined;
    if (!user || !user.role) {
      throw new ForbiddenException('Not authenticated');
    }
    const role = user.role;
    if (role === 'SUPER_ADMIN') return true;

    const missing = permissions.filter((p) => !hasPermission(role, p));
    if (missing.length > 0) {
      throw new ForbiddenException(`Insufficient permissions: ${missing.join(', ')}`);
    }
    return true;
  }
}
