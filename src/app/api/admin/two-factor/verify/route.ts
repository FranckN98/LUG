import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import {
  createAdminSession,
  readTwoFactorToken,
  sessionCookieOptions,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  TWO_FACTOR_COOKIE,
} from '@/lib/adminAuth';
import { verifyTotp } from '@/lib/totp';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

/**
 * Checks the 6-digit code after a correct password. On the first login it also
 * confirms the setup. On success the real session is opened (flagged as
 * two-factor) and the temporary code-step cookie is removed.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const pending = readTwoFactorToken(cookies().get(TWO_FACTOR_COOKIE)?.value);
  if (!pending) {
    return NextResponse.json({ error: 'Session expirée. Reconnectez-vous.' }, { status: 401 });
  }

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
  if (!user || user.status !== 'active' || user.sessionVersion !== pending.sv || !user.totpSecret) {
    return NextResponse.json({ error: 'Session expirée. Reconnectez-vous.' }, { status: 401 });
  }
  if (pending.mode === 'verify' && !user.totpEnabledAt) {
    return NextResponse.json({ error: 'Session expirée. Reconnectez-vous.' }, { status: 401 });
  }

  const step = verifyTotp(user.totpSecret, code, { lastStep: user.totpLastStep });
  if (step === null) {
    await logAdminAction({ userId: user.id, action: 'login_failed', resource: 'auth', ip, details: 'wrong two-factor code' });
    return NextResponse.json({ error: 'Code incorrect ou expiré. Saisissez le code affiché maintenant.' }, { status: 401 });
  }

  const firstSetup = !user.totpEnabledAt;
  // Only accept the step if it is still newer than the last one (two tabs submitting at once).
  const claimed = await prisma.adminUser.updateMany({
    where: { id: user.id, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] },
    data: { totpLastStep: step, lastLoginAt: new Date(), ...(firstSetup ? { totpEnabledAt: new Date() } : {}) },
  });
  if (claimed.count !== 1) {
    return NextResponse.json({ error: 'Ce code a déjà été utilisé. Attendez le suivant.' }, { status: 401 });
  }

  if (firstSetup) await logAdminAction({ userId: user.id, action: 'two_factor_enabled', resource: 'auth', ip });
  await logAdminAction({ userId: user.id, action: 'login', resource: 'auth', ip, details: 'with two-factor code' });

  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, createAdminSession(user, { twoFactor: true }), sessionCookieOptions(req, SESSION_TTL_SECONDS));
  res.cookies.set(TWO_FACTOR_COOKIE, '', sessionCookieOptions(req, 0));
  return res;
}
