import { prisma } from '@/lib/prisma';
import { isAdminRole, type AdminRole, type AdminUserStatus } from '@/lib/adminRoles';

/** The spec requires at least 2 active owners at all times. */
export const MIN_OWNERS = 2;

export type UserChange = { role?: AdminRole; status?: AdminUserStatus };

/**
 * Clears someone's two-factor setup (lost phone). They set it up again at their
 * next login, and their open sessions stop. Nobody resets their own.
 */
export async function resetTwoFactor(actorId: string, targetId: string): Promise<{ ok: true } | { error: string; status: number }> {
  if (actorId === targetId) {
    return { error: 'Vous ne pouvez pas réinitialiser votre propre double authentification. Demandez à un autre owner.', status: 400 };
  }
  const target = await prisma.adminUser.findUnique({ where: { id: targetId }, select: { id: true } });
  if (!target) return { error: 'Utilisateur introuvable.', status: 404 };
  await prisma.adminUser.update({
    where: { id: targetId },
    data: { totpSecret: null, totpEnabledAt: null, totpLastStep: null, sessionVersion: { increment: 1 } },
  });
  return { ok: true };
}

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
  if (change.role !== undefined && !isAdminRole(change.role)) return { error: 'Rôle inconnu.', status: 400 };
  if (change.status !== undefined && change.status !== 'active' && change.status !== 'disabled') {
    return { error: 'Statut inconnu.', status: 400 };
  }

  return prisma.$transaction(async (tx) => {
    const target = await tx.adminUser.findUnique({ where: { id: targetId } });
    if (!target) return { error: 'Utilisateur introuvable.', status: 404 };

    const nextRole = change.role ?? target.role;
    const nextStatus = change.status ?? target.status;
    if (nextRole === target.role && nextStatus === target.status) {
      return { ok: true as const, before: { role: target.role, status: target.status } };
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
    return { ok: true as const, before: { role: target.role, status: target.status } };
  });
}
