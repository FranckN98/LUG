import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import { ADMIN_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/adminRoles';
import { ALL_PERMISSIONS, defaultPermissionsFor, sanitizePermissions, type Permission } from '@/lib/permissions';

/**
 * Admin roles as owners edit them in Users & roles.
 *
 * Built-in roles (owner, admin, events, partnerships, editor) work without a
 * database row, from the defaults in permissions.ts; a row is written the first
 * time an owner edits one. Owner is locked: always every permission. Custom
 * roles and personal roles ("Accès sur mesure", one person) only exist as rows.
 */

/** What people with tailor-made access are called (sidebar, emails, lists). */
export const PERSONAL_ROLE_NAME = 'Membre Level Up';

export type RoleInfo = {
  key: string;
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
  isOwner: boolean;
  /** Set for a personal role: the one person it was made for. */
  personalForEmail: string | null;
};

type RoleRow = {
  key: string;
  name: string;
  description: string;
  permissions: string;
  isSystem: boolean;
  personalForEmail: string | null;
};

function parsePermissions(json: string): Permission[] {
  try {
    return sanitizePermissions(JSON.parse(json));
  } catch {
    return [];
  }
}

function builtIn(key: string): RoleInfo | null {
  const defaults = defaultPermissionsFor(key);
  if (!defaults) return null;
  const isOwner = key === 'owner';
  return {
    key,
    name: ROLE_LABELS[key as keyof typeof ROLE_LABELS] ?? key,
    description: ROLE_DESCRIPTIONS[key as keyof typeof ROLE_DESCRIPTIONS] ?? '',
    permissions: isOwner ? [...ALL_PERMISSIONS] : defaults,
    isSystem: true,
    isOwner,
    personalForEmail: null,
  };
}

function fromRow(row: RoleRow): RoleInfo {
  const isOwner = row.key === 'owner';
  return {
    key: row.key,
    name: row.personalForEmail ? PERSONAL_ROLE_NAME : row.name,
    description: row.description,
    permissions: isOwner ? [...ALL_PERMISSIONS] : parsePermissions(row.permissions),
    isSystem: row.isSystem,
    isOwner,
    personalForEmail: row.personalForEmail,
  };
}

/** A role by key, or null if it doesn't exist. */
export async function getRole(key: string): Promise<RoleInfo | null> {
  if (!key) return null;
  if (key === 'owner') return builtIn('owner');
  try {
    const row = await prisma.adminRoleRecord.findUnique({ where: { key } });
    if (row) return fromRow(row);
  } catch {
    // Table not migrated yet: fall back to the built-in defaults.
  }
  return builtIn(key);
}

/** Every role: built-in ones (edited or not), then custom and personal ones. */
export async function listRoles(): Promise<RoleInfo[]> {
  let rows: RoleRow[] = [];
  try {
    rows = await prisma.adminRoleRecord.findMany({ orderBy: { createdAt: 'asc' } });
  } catch {
    rows = [];
  }
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const system = ADMIN_ROLES.map((key) => (key !== 'owner' && byKey.has(key) ? fromRow(byKey.get(key)!) : builtIn(key)!));
  const custom = rows.filter((r) => !(ADMIN_ROLES as readonly string[]).includes(r.key)).map(fromRow);
  return [...system, ...custom];
}

function newKey(prefix: string): string {
  return `${prefix}-${randomBytes(5).toString('hex')}`;
}

export type RoleInput = { name: string; description?: string; permissions: unknown };

function cleanName(value: unknown): string | null {
  const name = typeof value === 'string' ? value.trim() : '';
  return name.length >= 2 && name.length <= 60 ? name : null;
}

export async function createRole(input: RoleInput, personalForEmail: string | null = null): Promise<RoleInfo | { error: string }> {
  const name = cleanName(input.name);
  if (!name) return { error: 'Donnez un nom au rôle (2 à 60 caractères).' };
  const row = await prisma.adminRoleRecord.create({
    data: {
      key: newKey(personalForEmail ? 'personal' : 'custom'),
      name,
      description: (input.description ?? '').toString().trim().slice(0, 200),
      permissions: JSON.stringify(sanitizePermissions(input.permissions)),
      isSystem: false,
      personalForEmail,
    },
  });
  return fromRow(row);
}

/** Updates a role (owner is locked). Built-in roles get their row on first edit. */
export async function updateRole(key: string, input: Partial<RoleInput>): Promise<RoleInfo | { error: string; status?: number }> {
  if (key === 'owner') return { error: 'Le rôle Owner a toujours tous les accès : il ne se modifie pas.', status: 400 };
  const current = await getRole(key);
  if (!current) return { error: 'Rôle introuvable.', status: 404 };
  const name = input.name !== undefined ? cleanName(input.name) : current.name;
  if (!name) return { error: 'Donnez un nom au rôle (2 à 60 caractères).' };
  const data = {
    name,
    description: input.description !== undefined ? input.description.toString().trim().slice(0, 200) : current.description,
    permissions: JSON.stringify(input.permissions !== undefined ? sanitizePermissions(input.permissions) : current.permissions),
  };
  const row = await prisma.adminRoleRecord.upsert({
    where: { key },
    update: data,
    create: { key, ...data, isSystem: current.isSystem, personalForEmail: current.personalForEmail },
  });
  return fromRow(row);
}

/** Deletes a custom role nobody holds. Built-in roles can't be deleted. */
export async function deleteRole(key: string): Promise<{ ok: true } | { error: string; status: number }> {
  if ((ADMIN_ROLES as readonly string[]).includes(key)) return { error: 'Les rôles de base ne se suppriment pas.', status: 400 };
  const members = await prisma.adminUser.count({ where: { role: key } });
  if (members > 0) return { error: `Ce rôle est attribué à ${members} personne(s). Changez d'abord leur rôle.`, status: 409 };
  const pending = await prisma.adminInvite.count({ where: { role: key, acceptedAt: null, revokedAt: null } });
  if (pending > 0) return { error: 'Une invitation en attente utilise ce rôle. Annulez-la d’abord.', status: 409 };
  await prisma.adminRoleRecord.deleteMany({ where: { key } });
  return { ok: true };
}
