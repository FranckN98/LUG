import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import {
  createAdminSession,
  emailCodeMatches,
  readTwoFactorToken,
  sessionCookieOptions,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  TWO_FACTOR_COOKIE,
} from '@/lib/adminAuth';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp, rateLimit, resetRateLimit } from '@/lib/rateLimit';

const EXPIRED = 'Code expiré. Reconnectez-vous pour en recevoir un nouveau.';

/**
 * Checks the 6-digit code an owner received by email after a correct password.
 * On success the real session is opened (flagged as two-factor) and the
 * code-step cookie is removed. A code works once: any login after it was sent
 * makes it unusable.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const pending = readTwoFactorToken(cookies().get(TWO_FACTOR_COOKIE)?.value);
  if (!pending) return NextResponse.json({ error: EXPIRED }, { status: 401 });

  // 5 wrong codes per 15 min, per person and per network.
  for (const id of [`user:${pending.uid}`, `ip:${ip}`]) {
    const limit = rateLimit({ key: 'admin-2fa', id, windowMs: 15 * 60 * 1000, max: 5, blockMs: 15 * 60 * 1000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Trop de tentatives. Réessayez plus tard.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
      );
    }
  }

  const body = (await req.json().catch(() => ({}))) as { code?: unknown };
  const code = typeof body.code === 'string' ? body.code : '';

  const user = await prisma.adminUser.findUnique({ where: { id: pending.uid } });
  if (!user || user.status !== 'active' || user.sessionVersion !== pending.sv) {
    return NextResponse.json({ error: EXPIRED }, { status: 401 });
  }
  if (user.lastLoginAt && user.lastLoginAt.getTime() >= pending.iat) {
    return NextResponse.json({ error: 'Ce code a déjà été utilisé. Reconnectez-vous pour en recevoir un nouveau.' }, { status: 401 });
  }
  if (!emailCodeMatches(pending, code)) {
    await logAdminAction({ userId: user.id, action: 'login_failed', resource: 'auth', ip, details: 'wrong email code' });
    return NextResponse.json({ error: 'Code incorrect. Vérifiez le dernier email reçu.' }, { status: 401 });
  }

  await prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  // Only wrong codes count towards the limit.
  resetRateLimit('admin-2fa', `user:${user.id}`);
  resetRateLimit('admin-2fa', `ip:${ip}`);
  await logAdminAction({ userId: user.id, action: 'login', resource: 'auth', ip, details: 'with email code' });

  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, createAdminSession(user, { twoFactor: true }), sessionCookieOptions(req, SESSION_TTL_SECONDS));
  res.cookies.set(TWO_FACTOR_COOKIE, '', sessionCookieOptions(req, 0));
  return res;
}
