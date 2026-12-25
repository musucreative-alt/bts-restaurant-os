import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditService } from './audit.service';
import { AUDIT_LOG_KEY, AuditLogOptions } from './decorators/audit.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly audit: AuditService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const metadata = this.reflector.get<AuditLogOptions>(
      AUDIT_LOG_KEY,
      context.getHandler(),
    );
    if (!metadata) {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest() as {
      user?: { id?: string };
      tenant?: { restaurantId: string | null; branchIds: string[] };
      ip?: string;
      body?: unknown;
      params?: { [key: string]: unknown };
      route?: { path?: string };
    };
    const user = req.user;

    return next.handle().pipe(
      tap(async (result) => {
        try {
          const entityId =
            metadata.extractEntityId?.(req.body, req.params ?? {}) ??
            (req.params as { id?: string })?.id ??
            (req.body as { id?: string })?.id ??
            (result as { id?: string })?.id ??
            null;

          await this.audit.log({
            actorId: user?.id ?? null,
            action: metadata.action,
            module: metadata.module,
            entityId,
            entityType:
              metadata.entityType ??
              (req.route?.path?.replace(/[^a-zA-Z]/g, '_') || 'endpoint'),
            oldValues: null,
            newValues:
              metadata.action === 'DELETE'
                ? null
                : ((result as Record<string, unknown>) ?? null),
            ip: req.ip ?? null,
            restaurantId: req.tenant?.restaurantId ?? null,
            branchId: req.tenant?.branchIds?.[0] ?? null,
          });
        } catch {
          // Audit failure must never break the request.
        }
      }),
    );
  }
}
