import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request } from 'express';

/* Lightweight auth for offline-capable POS. Clients send
 * x-user-id / x-user-role / x-user-name on each request. */
@Injectable()
export class CurrentUserMiddleware implements NestMiddleware {
  use(
    req: Request & {
      user?: { id?: string; roles?: string[]; name?: string };
    },
    _res: any,
    next: () => void,
  ) {
    const role = (req.headers['x-user-role'] as string) || 'cashier';
    req.user = {
      id: (req.headers['x-user-id'] as string) || undefined,
      roles: [role],
      name: (req.headers['x-user-name'] as string) || undefined,
    };
    next();
  }
}
