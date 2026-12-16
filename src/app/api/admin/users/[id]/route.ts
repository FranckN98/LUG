import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/adminAuth';
import { changeAdminUser, deleteAdminUser, setUserPermissions, type UserChange } from '@/lib/adminUsers';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp } from '@/lib/rateLimit';

/** Change a user's role and/or status (active | disabled). Accounts are never deleted. */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await authorize('users:write');
  if (response) return response;

  const body = (await req.json().catch(() => ({}))) as Partial<UserChange> & { permissions?: unknown };

  // Tailor-made access for this one person.
  if (body.permissions !== undefined) {
    const result = await setUserPermissions(user.id, params.id, body.permissions);
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
    await logAdminAction({ userId: user.id, action: 'access_change', resource: 'users', resourceId: params.id, ip: getClientIp(req), details: `personal role ${result.roleKey}` });
    return NextResponse.json({ ok: true });
  }

  const change: UserChange = {};
  if (body.role !== undefined) change.role = body.role;
  if (body.status !== undefined) change.status = body.status;
  if (change.role === undefined && change.status === undefined) {
    return NextResponse.json({ error: 'Rien à modifier.' }, { status: 400 });
  }

  const result = await changeAdminUser(user.id, params.id, change);
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });

  const ip = getClientIp(req);
  if (change.role !== undefined && change.role !== result.before.role) {
    await logAdminAction({ userId: user.id, action: 'role_change', resource: 'users', resourceId: params.id, ip, details: `${result.before.role} -> ${change.role}` });
  }
  if (change.status !== undefined && change.status !== result.before.status) {
    await logAdminAction({ userId: user.id, action: change.status === 'disabled' ? 'disable' : 'enable', resource: 'users', resourceId: params.id, ip });
  }
  return NextResponse.json({ ok: true });
}

/** Deletes an account for good. Owners only (users:delete). */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await authorize('users:delete');
  if (response) return response;

  const result = await deleteAdminUser(user.id, params.id);
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  // The account is gone, so the log keeps who it was in the details.
  await logAdminAction({ userId: user.id, action: 'user_delete', resource: 'users', resourceId: params.id, ip: getClientIp(req), details: `${result.deleted.name} <${result.deleted.email}> (${result.deleted.role})` });
  return NextResponse.json({ ok: true });
}
