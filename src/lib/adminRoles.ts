/**
 * Admin roles. What each role may do is defined in src/lib/permissions.ts
 * (owner > admin > events / partnerships / editor / media).
 */
export const ADMIN_ROLES = ['owner', 'admin', 'events', 'partnerships', 'editor', 'media'] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && (ADMIN_ROLES as readonly string[]).includes(value);
}

export const ADMIN_USER_STATUSES = ['active', 'disabled'] as const;

export type AdminUserStatus = (typeof ADMIN_USER_STATUSES)[number];

export const ROLE_LABELS: Record<AdminRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  events: 'Événements & Membres',
  partnerships: 'Partenariats',
  editor: 'Éditeur',
  media: 'Média',
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  owner: 'Tout, y compris les utilisateurs, les rôles et les suppressions définitives.',
  admin: 'Tout le contenu et toutes les données, sans les utilisateurs ni les suppressions définitives.',
  events: 'Éditions, billetterie, stands, feedback et adhésions.',
  partnerships: 'Sponsors, PDFs, emails de prospection et stands.',
  editor: 'Blog, newsletter (brouillon), page d’accueil et Linktree.',
  media: 'Médiathèque uniquement.',
};
