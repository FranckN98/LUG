import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authorize } from '@/lib/adminAuth';
import { isAdminRole } from '@/lib/adminRoles';
import { createInvite, inviteLink, sendInviteEmail } from '@/lib/adminInvites';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp } from '@/lib/rateLimit';

/** Resend: replaces the invitation with a new one (new link, new 48 h), and emails it. */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await authorize('users:write');
  if (response) return response;

  const previous = await prisma.adminInvite.findUnique({ where: { id: params.id } });
  if (!previous || previous.acceptedAt || previous.revokedAt || !isAdminRole(previous.role)) {
    return NextResponse.json({ error: "Cette invitation n'est plus en attente." }, { status: 404 });
  }

  const { invite, token } = await createInvite({ email: previous.email, role: previous.role, invitedById: user.id });
  const link = inviteLink(req.nextUrl.origin, token);
  const emailSent = await sendInviteEmail({ to: previous.email, role: previous.role, link, inviterName: user.name });

  await logAdminAction({
    userId: user.id,
    action: 'invite_resent',
    resource: 'users',
    resourceId: invite.id,
    ip: getClientIp(req),
    details: `${previous.email}${emailSent ? '' : ' (email not sent)'}`,
  });
  return NextResponse.json({ ok: true, emailSent, link });
}

/** Cancels a pending invitation: its link stops working. */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await authorize('users:write');
  if (response) return response;

  const revoked = await prisma.adminInvite.updateMany({
    where: { id: params.id, acceptedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (revoked.count === 0) return NextResponse.json({ error: "Cette invitation n'est plus en attente." }, { status: 404 });

  await logAdminAction({ userId: user.id, action: 'invite_revoked', resource: 'users', resourceId: params.id, ip: getClientIp(req) });
  return NextResponse.json({ ok: true });
}
