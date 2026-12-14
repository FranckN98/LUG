import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authorize } from '@/lib/adminAuth';
import { isAdminRole } from '@/lib/adminRoles';
import { createInvite, inviteLink, normalizeEmail, sendInviteEmail } from '@/lib/adminInvites';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp } from '@/lib/rateLimit';

/**
 * Invites someone by email with a role. Sends the email and also returns the
 * link, so the owner can pass it on another way if the email doesn't arrive.
 */
export async function POST(req: NextRequest) {
  const { user, response } = await authorize('users:write');
  if (response) return response;

  const body = (await req.json().catch(() => ({}))) as { email?: unknown; role?: unknown };
  const email = normalizeEmail(body.email);
  if (!email) return NextResponse.json({ error: 'Adresse email invalide.' }, { status: 400 });
  if (!isAdminRole(body.role)) return NextResponse.json({ error: 'Choisissez un rôle.' }, { status: 400 });

  const existing = await prisma.adminUser.findUnique({ where: { email }, select: { status: true } });
  if (existing) {
    return NextResponse.json(
      {
        error:
          existing.status === 'disabled'
            ? 'Un compte désactivé existe pour cet email. Réactivez-le dans la liste des utilisateurs.'
            : 'Un compte existe déjà pour cet email. Changez son rôle dans la liste des utilisateurs.',
      },
      { status: 409 },
    );
  }

  const { invite, token } = await createInvite({ email, role: body.role, invitedById: user.id });
  const link = inviteLink(req.nextUrl.origin, token);
  const emailSent = await sendInviteEmail({ to: email, role: body.role, link, inviterName: user.name });

  await logAdminAction({
    userId: user.id,
    action: 'invite',
    resource: 'users',
    resourceId: invite.id,
    ip: getClientIp(req),
    details: `${email} as ${body.role}${emailSent ? '' : ' (email not sent)'}`,
  });

  return NextResponse.json({ ok: true, emailSent, link });
}
