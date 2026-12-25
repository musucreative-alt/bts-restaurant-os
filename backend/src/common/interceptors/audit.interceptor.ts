import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditService } from '../../audit/audit.service';
import { AuditLogInput } from '../../audit/audit.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const actorId = user?.id || 'system';
    const actorEmail = user?.email || 'system';
    const ipAddress = request.ip || request.connection?.remoteAddress || '';

    return next.handle().pipe(
      tap(async (data) => {
        try {
          const route = context.getHandler();
          const action = (route as any).name || context.getHandler().name;
          const module = context.getClass().name.replace('Controller', '');
          const logData: AuditLogInput = {
            actorId,
            action,
            module,
            entityId: (data as any)?.id || '',
            entityType: module,
            oldValues: null,
            newValues: data as Record<string, unknown>,
            ip: ipAddress,
            restaurantId: (user as any)?.restaurantId || null,
            branchId: (user as any)?.branchId || null,
          };
          await this.auditService.log(logData);
        } catch (err: any) {
          // Never fail the request because of audit logging
          console.error('Audit logging failed:', err?.message ?? err);
        }
      }),
    );
  }
}
