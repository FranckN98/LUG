import { prisma } from '@/lib/prisma';
import { type AdminUserStatus } from '@/lib/adminRoles';
import { createRole, getRole, updateRole, PERSONAL_ROLE_NAME } from '@/lib/roleStore';
import { sanitizePermissions } from '@/lib/permissions';

/** The spec requires at least 2 active owners at all times. */
export const MIN_OWNERS = 2;

export type UserChange = { role?: string; status?: AdminUserStatus };


/**
 * Applies a role or status change, enforcing the rules of the RBAC spec:
 * nobody changes their own role or status, and an owner can't be demoted or
 * disabled if that would leave fewer than MIN_OWNERS active owners. Any
 * change signs the user out of every session.
 */
export async function changeAdminUser(
  actorId: string,
  targetId: string,
  change: UserChange,
): Promise<{ ok: true; before: { role: string; status: string } } | { error: string; status: number }> {
  if (actorId === targetId) {
    return { error: 'Vous ne pouvez pas modifier votre propre rôle ou statut. Demandez à un autre owner.', status: 400 };
  }
  if (change.status !== undefined && change.status !== 'active' && change.status !== 'disabled') {
    return { error: 'Statut inconnu.', status: 400 };
  }

  if (change.role !== undefined) {
    const role = await getRole(change.role);
    if (!role) return { error: 'Rôle inconnu.', status: 400 };
    if (role.personalForEmail) {
      const target = await prisma.adminUser.findUnique({ where: { id: targetId }, select: { email: true } });
      if (target?.email !== role.personalForEmail) {
        return { error: 'Cet accès sur mesure appartient à une autre personne.', status: 400 };
      }
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    const target = await tx.adminUser.findUnique({ where: { id: targetId } });
    if (!target) return { error: 'Utilisateur introuvable.', status: 404 };
    // Keep the values before the change (for the audit log and personal role cleanup).
    const before = { role: target.role, status: target.status };

    const nextRole = change.role ?? target.role;
    const nextStatus = change.status ?? target.status;
    if (nextRole === target.role && nextStatus === target.status) {
      return { ok: true as const, before };
    }

    const losesOwner = target.role === 'owner' && target.status === 'active' && (nextRole !== 'owner' || nextStatus !== 'active');
    if (losesOwner) {
      const activeOwners = await tx.adminUser.count({ where: { role: 'owner', status: 'active' } });
      if (activeOwners - 1 < MIN_OWNERS) {
        return {
          error: `Il doit toujours rester au moins ${MIN_OWNERS} owners actifs. Nommez d'abord un autre owner.`,
          status: 409,
        };
      }
    }

    await tx.adminUser.update({
      where: { id: targetId },
      data: { role: nextRole, status: nextStatus, sessionVersion: { increment: 1 } },
    });
    return { ok: true as const, before };
  });

  if ('ok' in result && result.before && change.role !== undefined && result.before.role !== change.role) {
    await removePersonalRoleIfUnused(result.before.role);
  }
  return result;
}

/**
 * Deletes an account for good (owners only). Nobody deletes their own account,
 * and an active owner can't be deleted if fewer than MIN_OWNERS would remain.
 * Audit log entries and invitations they sent stay (their link becomes empty);
 * their personal role goes with them.
 */
export async function deleteAdminUser(
  actorId: string,
  targetId: string,
): Promise<{ ok: true; deleted: { email: string; name: string; role: string } } | { error: string; status: number }> {
  if (actorId === targetId) return { error: 'Vous ne pouvez pas supprimer votre propre compte. Demandez à un autre owner.', status: 400 };
  const result = await prisma.$transaction(async (tx) => {
    const target = await tx.adminUser.findUnique({ where: { id: targetId } });
    if (!target) return { error: 'Utilisateur introuvable.', status: 404 };
    if (target.role === 'owner' && target.status === 'active') {
      const activeOwners = await tx.adminUser.count({ where: { role: 'owner', status: 'active' } });
      if (activeOwners - 1 < MIN_OWNERS) {
        return { error: `Il doit toujours rester au moins ${MIN_OWNERS} owners actifs. Nommez d'abord un autre owner.`, status: 409 };
      }
    }
    await tx.adminUser.delete({ where: { id: targetId } });
    return { ok: true as const, deleted: { email: target.email, name: target.name, role: target.role } };
  });
  if ('ok' in result && result.deleted) await removePersonalRoleIfUnused(result.deleted.role);
  return result as { ok: true; deleted: { email: string; name: string; role: string } } | { error: string; status: number };
}

async function removePersonalRoleIfUnused(key: string): Promise<void> {
  const role = await getRole(key);
  if (!role?.personalForEmail) return;
  const holders = await prisma.adminUser.count({ where: { role: key } });
  if (holders === 0) await prisma.adminRoleRecord.deleteMany({ where: { key } });
}

/**
 * Sets one person's access directly ("Modifier les accès"). If they already
 * have their own personal role it is updated; otherwise a personal role is
 * created from the chosen access and given to them. Owners keep everything:
 * change their role first. Nobody edits their own access.
 */
export async function setUserPermissions(
  actorId: string,
  targetId: string,
  permissionsInput: unknown,
): Promise<{ ok: true; roleKey: string } | { error: string; status: number }> {
  if (actorId === targetId) return { error: 'Vous ne pouvez pas modifier vos propres accès. Demandez à un autre owner.', status: 400 };
  const permissions = sanitizePermissions(permissionsInput);
  if (permissions.length === 0) return { error: 'Cochez au moins un accès.', status: 400 };
  const target = await prisma.adminUser.findUnique({ where: { id: targetId } });
  if (!target) return { error: 'Utilisateur introuvable.', status: 404 };
  if (target.role === 'owner') {
    return { error: 'Un owner a tous les accès. Changez d’abord son rôle pour lui donner des accès sur mesure.', status: 400 };
  }

  const current = await getRole(target.role);
  if (current?.personalForEmail === target.email) {
    const updated = await updateRole(current.key, { permissions });
    if ('error' in updated) return { error: updated.error, status: updated.status ?? 400 };
    return { ok: true, roleKey: current.key };
  }

  const created = await createRole({ name: PERSONAL_ROLE_NAME, permissions }, target.email);
  if ('error' in created) return { error: created.error, status: 400 };
  await prisma.adminUser.update({ where: { id: targetId }, data: { role: created.key } });
  return { ok: true, roleKey: created.key };
}
