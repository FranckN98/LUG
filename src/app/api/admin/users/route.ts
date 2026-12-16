import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

/** Admin accounts and pending invitations. Never returns password or token hashes. */
export async function GET() {
  const unauthorized = await requirePermission('users:read');
  if (unauthorized) return unauthorized;

  const [users, invites] = await Promise.all([
    prisma.adminUser.findMany({
      select: { id: true, email: true, name: true, role: true, status: true, lastLoginAt: true, createdAt: true, totpEnabledAt: true },
      orderBy: [{ status: 'asc' }, { name: 'asc' }],
    }),
    prisma.adminInvite.findMany({
      where: { acceptedAt: null, revokedAt: null },
      select: { id: true, email: true, role: true, expiresAt: true, createdAt: true, invitedBy: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const now = new Date();
  return NextResponse.json({
    users: users.map(({ totpEnabledAt, ...u }) => ({ ...u, twoFactorEnabled: !!totpEnabledAt })),
    invites: invites.map((i) => ({ ...i, expired: i.expiresAt <= now })),
  });
}
