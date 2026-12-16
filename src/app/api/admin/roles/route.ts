import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authorize, requirePermission } from '@/lib/adminAuth';
import { createRole, listRoles } from '@/lib/roleStore';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

/** Every role with its permissions and how many people hold it. */
export async function GET() {
  const unauthorized = await requirePermission('users:read');
  if (unauthorized) return unauthorized;

  const [roles, counts] = await Promise.all([
    listRoles(),
    prisma.adminUser.groupBy({ by: ['role'], _count: { _all: true }, where: { status: 'active' } }),
  ]);
  const members = new Map(counts.map((c) => [c.role, c._count._all]));
  return NextResponse.json({ roles: roles.map((r) => ({ ...r, members: members.get(r.key) ?? 0 })) });
}

/** Creates a custom role. */
export async function POST(req: NextRequest) {
  const { user, response } = await authorize('users:write');
  if (response) return response;

  const body = (await req.json().catch(() => ({}))) as { name?: unknown; description?: unknown; permissions?: unknown };
  const created = await createRole({ name: String(body.name ?? ''), description: String(body.description ?? ''), permissions: body.permissions });
  if ('error' in created) return NextResponse.json({ error: created.error }, { status: 400 });

  await logAdminAction({ userId: user.id, action: 'role_create', resource: 'users', resourceId: created.key, ip: getClientIp(req), details: `${created.name}: ${created.permissions.length} permission(s)` });
  return NextResponse.json({ ok: true, role: created });
}
