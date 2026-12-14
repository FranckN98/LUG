import { NextRequest, NextResponse } from 'next/server';
import { rateLimit, getClientIp } from '@/lib/rateLimit';
import { createAdminSession, sessionCookieOptions, SESSION_COOKIE, SESSION_TTL_SECONDS } from '@/lib/adminAuth';
import { prisma } from '@/lib/prisma';
import { verifyAgainstDummy, verifyPassword } from '@/lib/password';
import { logAdminAction } from '@/lib/auditLog';

const INVALID = 'Email ou mot de passe incorrect.';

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

  if (!process.env.ADMIN_SESSION_SECRET) {
    console.error('[admin-login] ADMIN_SESSION_SECRET is not set');
    return NextResponse.json({ error: 'Service indisponible.' }, { status: 503 });
  }

  const user = await prisma.adminUser.findUnique({ where: { email } });
  const valid = user ? await verifyPassword(password, user.passwordHash) : await verifyAgainstDummy(password);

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

  await prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await logAdminAction({ userId: user.id, action: 'login', resource: 'auth', ip });

  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, createAdminSession(user), sessionCookieOptions(req, SESSION_TTL_SECONDS));
  return res;
}
