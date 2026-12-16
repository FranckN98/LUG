import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import {
  createTwoFactorChallenge,
  readTwoFactorToken,
  sessionCookieOptions,
  TWO_FACTOR_COOKIE,
  TWO_FACTOR_TTL_SECONDS,
} from '@/lib/adminAuth';
import { maskEmail, sendLoginCodeEmail } from '@/lib/adminLoginEmails';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

/** Sends a new login code (the previous one stops working). Only after a correct password. */
export async function POST(req: NextRequest) {
  const pending = readTwoFactorToken(cookies().get(TWO_FACTOR_COOKIE)?.value);
  if (!pending) return NextResponse.json({ error: 'Code expiré. Reconnectez-vous.' }, { status: 401 });

  const limit = rateLimit({ key: 'admin-2fa-resend', id: pending.uid, windowMs: 10 * 60 * 1000, max: 3, blockMs: 10 * 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Trop de codes envoyés. Attendez quelques minutes.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } });
  }

  const user = await prisma.adminUser.findUnique({ where: { id: pending.uid } });
  if (!user || user.status !== 'active' || user.sessionVersion !== pending.sv) {
    return NextResponse.json({ error: 'Code expiré. Reconnectez-vous.' }, { status: 401 });
  }

  const { code, token } = createTwoFactorChallenge(user);
  if (!(await sendLoginCodeEmail({ to: user.email, name: user.name, code }))) {
    return NextResponse.json({ error: "Impossible d'envoyer le code. Réessayez dans un instant." }, { status: 503 });
  }
  await logAdminAction({ userId: user.id, action: 'login_code_resent', resource: 'auth', ip: getClientIp(req) });
  const res = NextResponse.json({ success: true, sentTo: maskEmail(user.email) });
  res.cookies.set(TWO_FACTOR_COOKIE, token, sessionCookieOptions(req, TWO_FACTOR_TTL_SECONDS));
  return res;
}
