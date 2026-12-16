import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/adminAuth';
import { deleteRole, updateRole } from '@/lib/roleStore';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp } from '@/lib/rateLimit';

/** Edits a role's name, description and permissions. Applies at once to everyone holding it. */
export async function PATCH(req: NextRequest, { params }: { params: { key: string } }) {
  const { user, response } = await authorize('users:write');
  if (response) return response;

  const body = (await req.json().catch(() => ({}))) as { name?: unknown; description?: unknown; permissions?: unknown };
  const updated = await updateRole(params.key, {
    ...(body.name !== undefined ? { name: String(body.name) } : {}),
    ...(body.description !== undefined ? { description: String(body.description) } : {}),
    ...(body.permissions !== undefined ? { permissions: body.permissions } : {}),
  });
  if ('error' in updated) return NextResponse.json({ error: updated.error }, { status: updated.status ?? 400 });

  await logAdminAction({ userId: user.id, action: 'role_update', resource: 'users', resourceId: params.key, ip: getClientIp(req), details: `${updated.name}: ${updated.permissions.length} permission(s)` });
  return NextResponse.json({ ok: true, role: updated });
}

/** Deletes a custom role nobody holds. Built-in roles stay. */
export async function DELETE(req: NextRequest, { params }: { params: { key: string } }) {
  const { user, response } = await authorize('users:delete');
  if (response) return response;

  const result = await deleteRole(params.key);
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  await logAdminAction({ userId: user.id, action: 'role_delete', resource: 'users', resourceId: params.key, ip: getClientIp(req) });
  return NextResponse.json({ ok: true });
}
