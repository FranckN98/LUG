/**
 * Admin roles. What each role may do is defined in the RBAC spec
 * (owner > admin > events / partnerships / editor / media).
 */
export const ADMIN_ROLES = ['owner', 'admin', 'events', 'partnerships', 'editor', 'media'] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && (ADMIN_ROLES as readonly string[]).includes(value);
}

export const ADMIN_USER_STATUSES = ['active', 'disabled'] as const;

export type AdminUserStatus = (typeof ADMIN_USER_STATUSES)[number];
