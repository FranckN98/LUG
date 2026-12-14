import { prisma } from '@/lib/prisma';
import { LEGACY_ADMIN_ID, storedUserId } from '@/lib/adminRoles';

export type AuditEntry = {
  userId?: string | null;
  /** e.g. login, login_failed, logout, publish, delete, export, send, role_change, invite */
  action: string;
  /** The resource acted on, e.g. auth, blog, newsletter_campaigns, users */
  resource: string;
  resourceId?: string | null;
  ip?: string | null;
  /** Short free text. Never put passwords, tokens or other secrets here. */
  details?: string | null;
};

/**
 * Records an admin action. A logging failure must never block the action
 * itself, so errors are reported to the server console and swallowed.
 */
export async function logAdminAction(entry: AuditEntry): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        userId: storedUserId(entry.userId),
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId ?? null,
        ip: entry.ip ?? null,
        details: (entry.userId === LEGACY_ADMIN_ID ? `[ancien compte partagé] ${entry.details ?? ''}`.trim() : entry.details)?.slice(0, 1000) ?? null,
      },
    });
  } catch (error) {
    console.error('[audit] failed to record admin action', entry.action, entry.resource, error);
  }
}
