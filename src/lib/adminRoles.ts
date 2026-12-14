/**
 * Admin roles. What each role may do is defined in src/lib/permissions.ts
 * (owner > admin > events / partnerships / editor).
 */
export const ADMIN_ROLES = ['owner', 'admin', 'events', 'partnerships', 'editor'] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && (ADMIN_ROLES as readonly string[]).includes(value);
}

/**
 * Session id of the old shared login, accepted only while no owner account
 * exists (see legacyLoginAllowed in adminAuth.ts). It is not a row in
 * admin_users, so it is never stored as a foreign key.
 */
export const LEGACY_ADMIN_ID = 'legacy-shared-account';

/** The id to store in a foreign key for this user: null for the legacy shared login. */
export function storedUserId(id: string | null | undefined): string | null {
  return !id || id === LEGACY_ADMIN_ID ? null : id;
}

export const ADMIN_USER_STATUSES = ['active', 'disabled'] as const;

export type AdminUserStatus = (typeof ADMIN_USER_STATUSES)[number];

export const ROLE_LABELS: Record<AdminRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  events: 'Événements & Membres',
  partnerships: 'Partenariats',
  editor: 'Éditeur',
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  owner: 'Tout, y compris les utilisateurs, les rôles et les suppressions définitives.',
  admin: 'Tout le contenu et toutes les données, sans les utilisateurs ni les suppressions définitives.',
  events: 'Éditions, billetterie, stands, feedback et adhésions.',
  partnerships: 'Sponsors, PDFs, emails de prospection et stands.',
  editor: 'Blog, newsletter (brouillon), page d’accueil, compte à rebours et Linktree.',
};
