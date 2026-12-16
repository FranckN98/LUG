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
  'speaker_applications',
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
  dashboard: { admin: 'P', events: 'L', partnerships: 'L', editor: 'L' },
  homepage: { admin: 'P', editor: 'P' },
  team: { admin: 'P', editor: 'B' },
  media: { admin: 'P', events: 'P', partnerships: 'P', editor: 'P' },
  blog: { admin: 'P', editor: 'P' },
  newsletter_subscribers: { admin: 'P', events: 'L', editor: 'L' },
  newsletter_campaigns: { admin: 'P', editor: 'B' },
  events: { admin: 'P', events: 'P', partnerships: 'L', editor: 'L' },
  speaker_applications: { admin: 'P', events: 'P' },
  communication: { admin: 'P', events: 'P', editor: 'B' },
  feedback: { admin: 'L', events: 'L', editor: 'L' },
  members: { admin: 'P', events: 'P' },
  analytics: { admin: 'L', events: 'L', partnerships: 'L' },
  email_templates: { admin: 'P', partnerships: 'P' },
  sponsor_documents: { admin: 'P', partnerships: 'P' },
  booths: { admin: 'P', events: 'P', partnerships: 'P' },
  partners: { admin: 'P', events: 'L', partnerships: 'P' },
  linktree: { admin: 'P', editor: 'P' },
  ticketing: { admin: 'P', events: 'P' },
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

/** Default permissions of the built-in roles. Owners can change them (except owner) in Users & roles. */
export const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<Permission>> = buildRolePermissions();

export function defaultPermissionsFor(role: string): Permission[] | null {
  const set = (ROLE_PERMISSIONS as Record<string, ReadonlySet<Permission> | undefined>)[role];
  return set ? Array.from(set) : null;
}

/**
 * A signed-in admin carries the permissions of their role, loaded from the
 * database (getAdminUser). Without that list (tests, built-in defaults), the
 * built-in role's defaults apply. Owners can always do everything.
 */
export type PermissionHolder = { role: string; permissions?: readonly string[] };

export function can(user: PermissionHolder | null | undefined, permission: Permission): boolean {
  if (!user) return false;
  if (user.role === 'owner') return true;
  if (user.permissions) return user.permissions.includes(permission);
  return (ROLE_PERMISSIONS as Record<string, ReadonlySet<Permission> | undefined>)[user.role]?.has(permission) ?? false;
}

export function canAny(user: PermissionHolder | null | undefined, permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(user, permission));
}

// ── Roles edited by owners ────────────────────────────────────────────────────

export const ALL_PERMISSIONS: readonly Permission[] = RESOURCES.flatMap((r) => ACTIONS.map((a) => `${r}:${a}` as Permission));

export function isPermission(value: unknown): value is Permission {
  return typeof value === 'string' && (ALL_PERMISSIONS as readonly string[]).includes(value);
}

/**
 * Rules of the spec that no edited role may break: managing users and roles,
 * and permanent deletion, stay with owners.
 */
export function isGrantable(permission: Permission): boolean {
  return !permission.startsWith('users:') && !permission.endsWith(':delete');
}

/** Keeps only known, grantable permissions, without duplicates. */
export function sanitizePermissions(input: unknown): Permission[] {
  if (!Array.isArray(input)) return [];
  return Array.from(new Set(input.filter(isPermission).filter(isGrantable)));
}

/** French names of the sections, for the role editor. */
export const RESOURCE_LABELS: Record<Resource, string> = {
  dashboard: 'Dashboard & KPI',
  homepage: "Page d'accueil & Countdown",
  team: 'Équipe',
  media: 'Médiathèque',
  blog: 'Blog & Impact',
  newsletter_subscribers: 'Newsletter : abonnés',
  newsletter_campaigns: 'Newsletter : campagnes',
  events: 'Événements',
  speaker_applications: 'Candidatures Speakers',
  communication: 'Communication (pop-up)',
  feedback: 'Feedback',
  members: 'Membres (adhésions)',
  analytics: 'Analytics',
  email_templates: 'Email Templates',
  sponsor_documents: 'PDFs Sponsors',
  booths: 'Stands',
  partners: 'Partenaires & Sponsors',
  linktree: 'Linktree',
  ticketing: 'Billetterie',
  users: 'Utilisateurs & rôles',
  audit_log: "Journal d'activité",
};

/** Sections shown in the role editor (users stays with owners). */
export const EDITABLE_RESOURCES: readonly Resource[] = RESOURCES.filter((r) => r !== 'users');

/** Sections where a CSV export or sending emails exists. */
export const EXPORTABLE_RESOURCES: readonly Resource[] = ['booths', 'feedback', 'members', 'newsletter_subscribers', 'events', 'ticketing', 'partners', 'sponsor_documents', 'speaker_applications'];
export const SENDABLE_RESOURCES: readonly Resource[] = SENDABLE;

export type AccessLevel = 'none' | 'read' | 'write' | 'publish';

export const ACCESS_LEVEL_LABELS: Record<AccessLevel, string> = {
  none: 'Aucun accès',
  read: 'Lecture',
  write: 'Brouillon (préparer)',
  publish: 'Publier',
};

export function accessLevelOf(permissions: readonly string[], resource: Resource): AccessLevel {
  if (permissions.includes(`${resource}:publish`)) return 'publish';
  if (permissions.includes(`${resource}:write`)) return 'write';
  if (permissions.includes(`${resource}:read`)) return 'read';
  return 'none';
}

/** Replaces one section's permissions in a list. */
export function withAccess(
  permissions: readonly string[],
  resource: Resource,
  level: AccessLevel,
  extras: { export?: boolean; send?: boolean } = {},
): Permission[] {
  const others = permissions.filter((p) => !p.startsWith(`${resource}:`)) as Permission[];
  if (level === 'none') return others;
  const actions: Action[] = level === 'read' ? ['read'] : level === 'write' ? ['read', 'write'] : ['read', 'write', 'publish'];
  if (extras.export && EXPORTABLE_RESOURCES.includes(resource)) actions.push('export');
  if (extras.send && SENDABLE.includes(resource) && level !== 'read') actions.push('send');
  return [...others, ...actions.map((a) => `${resource}:${a}` as Permission)];
}
