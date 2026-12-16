import { NextRequest, NextResponse } from 'next/server';
import { rateLimit, getClientIp, resetRateLimit } from '@/lib/rateLimit';
import {
  createAdminSession,
  createTwoFactorChallenge,
  legacyLoginAllowed,
  requiresTwoFactor,
  sessionCookieOptions,
  signingSecret,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  TWO_FACTOR_COOKIE,
  TWO_FACTOR_TTL_SECONDS,
} from '@/lib/adminAuth';
import { LEGACY_ADMIN_ID } from '@/lib/adminRoles';
import { createHash, timingSafeEqual } from 'crypto';
import { prisma } from '@/lib/prisma';
import { verifyAgainstDummy, verifyPassword } from '@/lib/password';
import { logAdminAction } from '@/lib/auditLog';
import { maskEmail, sendLoginCodeEmail } from '@/lib/adminLoginEmails';

const INVALID = 'Email ou mot de passe incorrect.';

/** Constant-time comparison of two strings of any length. */
function sameSecret(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** The old shared login (ADMIN_EMAIL / ADMIN_PASSWORD), accepted only while no owner account exists. */
async function isLegacyLogin(email: string, password: string): Promise<boolean> {
  const expectedEmail = (process.env.ADMIN_EMAIL ?? '').toLowerCase().trim();
  const expectedPassword = process.env.ADMIN_PASSWORD ?? '';
  if (!expectedEmail || !expectedPassword) return false;
  const matches = sameSecret(email, expectedEmail) && sameSecret(password, expectedPassword);
  return matches && (await legacyLoginAllowed());
}

export async function POST(req: NextRequest) {
  // Brute-force protection: 5 attempts per 15 min per IP, then 15 min lock.
  const ip = getClientIp(req);
  const limit = rateLimit({
    key: 'admin-login',
    id: ip,
    windowMs: 15 * 60 * 1000,
    max: 5,
    blockMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Réessayez plus tard.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  let email: string | undefined;
  let password: string | undefined;
  try {
    const body = await req.json();
    email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : undefined;
    password = typeof body?.password === 'string' ? body.password : undefined;
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }

  if (!email || !password) {
    return NextResponse.json({ error: INVALID }, { status: 401 });
  }

  if (!signingSecret()) {
    console.error('[admin-login] neither ADMIN_SESSION_SECRET nor ADMIN_PASSWORD is set');
    return NextResponse.json({ error: 'Service indisponible.' }, { status: 503 });
  }

  const user = await prisma.adminUser.findUnique({ where: { email } });
  const valid = user ? await verifyPassword(password, user.passwordHash) : await verifyAgainstDummy(password);

  if ((!user || !valid) && (await isLegacyLogin(email, password))) {
    await logAdminAction({ userId: LEGACY_ADMIN_ID, action: 'login', resource: 'auth', ip, details: 'no owner account yet' });
    const res = NextResponse.json({ success: true });
    res.cookies.set(SESSION_COOKIE, createAdminSession({ id: LEGACY_ADMIN_ID, sessionVersion: 0 }), sessionCookieOptions(req, SESSION_TTL_SECONDS));
    return res;
  }

  if (!user || !valid || user.status !== 'active') {
    await logAdminAction({
      userId: user?.id,
      action: 'login_failed',
      resource: 'auth',
      ip,
      details: !user ? 'unknown email' : !valid ? 'wrong password' : 'account disabled',
    });
    // Same message in every case, so the form does not reveal which emails have an account.
    return NextResponse.json({ error: INVALID }, { status: 401 });
  }

  // Correct password: only failed attempts count towards the limit.
  resetRateLimit('admin-login', ip);

  // Owners confirm each password login with a 6-digit code sent to their email.
  if (requiresTwoFactor(user.role)) {
    const { code, token } = createTwoFactorChallenge(user);
    const sent = await sendLoginCodeEmail({ to: user.email, name: user.name, code });
    if (!sent) {
      await logAdminAction({ userId: user.id, action: 'login_failed', resource: 'auth', ip, details: 'login code email not sent' });
      return NextResponse.json({ error: "Impossible d'envoyer le code de connexion par email. Réessayez dans un instant." }, { status: 503 });
    }
    await logAdminAction({ userId: user.id, action: 'login_password_ok', resource: 'auth', ip, details: 'email code sent' });
    const res = NextResponse.json({ success: true, twoFactor: 'email', sentTo: maskEmail(user.email) });
    res.cookies.set(TWO_FACTOR_COOKIE, token, sessionCookieOptions(req, TWO_FACTOR_TTL_SECONDS));
    return res;
  }

  await prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await logAdminAction({ userId: user.id, action: 'login', resource: 'auth', ip });

  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, createAdminSession(user), sessionCookieOptions(req, SESSION_TTL_SECONDS));
  return res;
}
