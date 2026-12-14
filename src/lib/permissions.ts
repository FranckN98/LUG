import { ADMIN_ROLES, type AdminRole } from '@/lib/adminRoles';

/**
 * Admin permissions, as `resource:action`.
 *
 * The matrix below is a copy of section 4 of the RBAC spec
 * (RBAC_admin_levelup.md). Change who can do what here, not in components
 * or route handlers: they only ask `can(role, 'blog:publish')`.
 */

export const RESOURCES = [
  'dashboard',
  'homepage',
  'team',
  'media',
  'blog',
  'newsletter_subscribers',
  'newsletter_campaigns',
  'events',
  'events_gallery',
  'communication',
  'feedback',
  'members',
  'analytics',
  'email_templates',
  'sponsor_documents',
  'booths',
  'partners',
  'linktree',
  'ticketing',
  'lemfi_contest',
  'users',
  'audit_log',
] as const;

export const ACTIONS = ['read', 'write', 'publish', 'send', 'delete', 'export'] as const;

export type Resource = (typeof RESOURCES)[number];
export type Action = (typeof ACTIONS)[number];
export type Permission = `${Resource}:${Action}`;

/**
 * Matrix levels:
 * - L: read only
 * - B: read and prepare a draft (write), without publishing or sending
 * - P: read, write, publish (and send, for campaigns and email templates); no permanent delete
 * Owners have every permission (level C), including delete; nobody else may delete.
 * A role missing from a row has no access to that section.
 */
type Level = 'L' | 'B' | 'P';

const MATRIX: Record<Resource, Partial<Record<Exclude<AdminRole, 'owner'>, Level>>> = {
  dashboard: { admin: 'P', events: 'L', partnerships: 'L', editor: 'L', media: 'L' },
  homepage: { admin: 'P', editor: 'P' },
  team: { admin: 'P', editor: 'B' },
  media: { admin: 'P', events: 'P', partnerships: 'P', editor: 'P', media: 'P' },
  blog: { admin: 'P', editor: 'P' },
  newsletter_subscribers: { admin: 'P', events: 'L', editor: 'L' },
  newsletter_campaigns: { admin: 'P', editor: 'B' },
  events: { admin: 'P', events: 'P', partnerships: 'L', editor: 'L' },
  // "Événements : galerie seulement" for the media role.
  events_gallery: { admin: 'P', events: 'P', media: 'B' },
  communication: { admin: 'P', events: 'P', editor: 'B' },
  feedback: { admin: 'L', events: 'L', editor: 'L' },
  members: { admin: 'P', events: 'P' },
  analytics: { admin: 'L', events: 'L', partnerships: 'L', editor: 'L' },
  email_templates: { admin: 'P', partnerships: 'P' },
  sponsor_documents: { admin: 'P', partnerships: 'P' },
  booths: { admin: 'P', events: 'P', partnerships: 'P' },
  partners: { admin: 'P', events: 'L', partnerships: 'P' },
  linktree: { admin: 'P', editor: 'P' },
  ticketing: { admin: 'P', events: 'P' },
  // Not in the spec's matrix: the contest holds participants' personal data.
  lemfi_contest: { admin: 'P' },
  users: {},
  audit_log: { admin: 'L' },
};

/** "Export CSV" row: admin exports what it can read; events and partnerships only their own sections. */
const EXPORTS: Partial<Record<Exclude<AdminRole, 'owner'>, readonly Resource[] | 'all-readable'>> = {
  admin: 'all-readable',
  events: ['events', 'ticketing', 'booths', 'feedback', 'members'],
  partnerships: ['booths', 'sponsor_documents', 'partners'],
};

/** Resources where "P" also allows sending emails. */
const SENDABLE: readonly Resource[] = ['newsletter_campaigns', 'email_templates'];

function actionsForLevel(resource: Resource, level: Level): Action[] {
  if (level === 'L') return ['read'];
  if (level === 'B') return ['read', 'write'];
  return SENDABLE.includes(resource) ? ['read', 'write', 'publish', 'send'] : ['read', 'write', 'publish'];
}

function buildRolePermissions(): Record<AdminRole, ReadonlySet<Permission>> {
  const result = {} as Record<AdminRole, Set<Permission>>;
  for (const role of ADMIN_ROLES) {
    const permissions = new Set<Permission>();
    if (role === 'owner') {
      for (const resource of RESOURCES) for (const action of ACTIONS) permissions.add(`${resource}:${action}`);
    } else {
      for (const resource of RESOURCES) {
        const level = MATRIX[resource][role];
        if (!level) continue;
        for (const action of actionsForLevel(resource, level)) permissions.add(`${resource}:${action}`);
      }
      const exports = EXPORTS[role];
      for (const resource of RESOURCES) {
        const allowed = exports === 'all-readable' ? permissions.has(`${resource}:read`) : exports?.includes(resource);
        if (allowed) permissions.add(`${resource}:export`);
      }
    }
    result[role] = permissions;
  }
  return result;
}

export const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<Permission>> = buildRolePermissions();

export function can(user: { role: AdminRole } | null | undefined, permission: Permission): boolean {
  return !!user && ROLE_PERMISSIONS[user.role].has(permission);
}

export function canAny(user: { role: AdminRole } | null | undefined, permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(user, permission));
}
