import { SetMetadata } from '@nestjs/common';

export const AUDIT_LOG_KEY = 'audit:log';

export interface AuditLogOptions {
  action: string; // CREATE | UPDATE | DELETE | LOGIN | LOGOUT | REFRESH | VOID
  module: string; // users | restaurants | branches | billing | orders | ...
  entityType?: string;
  extractEntityId?: (
    body: unknown,
    params: { [key: string]: unknown },
  ) => string | null;
}

export function AuditLog(options: AuditLogOptions) {
  return SetMetadata(AUDIT_LOG_KEY, options);
}
