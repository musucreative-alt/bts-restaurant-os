import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const Tenant = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest() as {
      tenant?: TenantClaims;
    };
    if (!data) return request.tenant;
    return request.tenant?.[data as keyof TenantClaims];
  },
);

export interface TenantClaims {
  userId: string;
  restaurantId: string | null;
  branchIds: string[];
  role: string;
}
