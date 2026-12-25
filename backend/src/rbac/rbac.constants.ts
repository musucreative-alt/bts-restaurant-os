import { UserRole as Role } from '../entities/user.entity';

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  SUPER_ADMIN: ['*:*'],
  RESTAURANT_OWNER: [
    'restaurants:manage',
    'branches:manage',
    'users:manage',
    'orders:read',
    'orders:write',
    'payments:read',
    'billing:read',
    'audit:read',
    'inventory:read',
    'menu:manage',
  ],
  BRANCH_MANAGER: [
    'branches:read',
    'users:manage:own-branch',
    'orders:read',
    'orders:write:own-branch',
    'payments:read:own-branch',
    'billing:read:own-branch',
    'inventory:read:own-branch',
    'audit:read:own-branch',
  ],
  CASHIER: [
    'orders:read:own-branch',
    'orders:write:own-branch',
    'payments:create:own-branch',
    'billing:read:own-branch',
  ],
  WAITER: [
    'orders:read:own-branch',
    'orders:write:own-branch',
    'orders:write:own-table',
  ],
  KITCHEN_STAFF: [
    'orders:read:kitchen',
    'orders:update:kitchen-status',
  ],
  INVENTORY_MANAGER: [
    'inventory:manage',
    'orders:read:inventory',
  ],
  ACCOUNTANT: [
    'billing:read',
    'billing:write',
    'audit:read',
    'orders:read',
    'payments:read',
  ],
  DELIVERY_STAFF: [
    'orders:read:delivery',
    'orders:update:delivery-status',
  ],
  STAFF: ['orders:read', 'orders:write:own-branch'],
  CUSTOMER: ['orders:read:own', 'orders:create:own', 'payments:create:own'],
};

export function hasPermission(role: Role, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role] ?? [];
  if (perms.includes('*:*')) return true;
  return perms.some(
    (p) => p === permission || p === `${permission.split(':')[0]}:*`,
  );
}

export function canManageBranch(
  role: Role,
  userBranchIds: string[],
  targetBranchId: string,
): boolean {
  if (role === 'SUPER_ADMIN') return true;
  if (role === 'RESTAURANT_OWNER') return true;
  return userBranchIds.includes(targetBranchId);
}
