import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { TenantClaims } from './decorators/tenant.decorator';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(private readonly jwt: JwtService, private readonly config: ConfigService) {}

  use(req: Request & { tenant?: TenantClaims }, res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      next();
      return;
    }
    try {
      const payload = this.jwt.verify(header.split(' ')[1], {
        secret: this.config.get<string>('JWT_SECRET') ?? 'dev-change-me-in-production',
      });
      if (payload.type === 'access' && payload.sub) {
        req.tenant = {
          userId: payload.sub as string,
          restaurantId: (payload.restaurantId as string) ?? null,
          branchIds: Array.isArray(payload.branchIds) ? (payload.branchIds as string[]) : [],
          role: (payload.role as string) ?? 'CUSTOMER',
        };
      }
    } catch {
      // Invalid/expired token: no tenant context; auth guards reject the request.
    }
    next();
  }
}
