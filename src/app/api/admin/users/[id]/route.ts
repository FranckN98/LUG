import { NextRequest, NextResponse } from 'next/server';
import { authorize } from '@/lib/adminAuth';
import { changeAdminUser, type UserChange } from '@/lib/adminUsers';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp } from '@/lib/rateLimit';

/** Change a user's role and/or status (active | disabled). Accounts are never deleted. */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await authorize('users:write');
  if (response) return response;

  const body = (await req.json().catch(() => ({}))) as Partial<UserChange>;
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
