import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { createAdminSession, readSignedToken, sessionCookieOptions, SESSION_COOKIE, SESSION_TTL_SECONDS } from '@/lib/adminAuth';
import { exchangeCode, OAUTH_COOKIE, type OAuthState } from '@/lib/googleOAuth';
import { acceptInviteWithGoogle } from '@/lib/adminInvites';
import { logAdminAction } from '@/lib/auditLog';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

/**
 * A page that moves on to `target` from the site itself. The session cookie is
 * SameSite=Strict, so a navigation coming straight from Google's redirect
 * wouldn't carry it; this same-site hop does.
 */
function continueTo(target: string): NextResponse {
  const safe = target.replace(/"/g, '');
  return new NextResponse(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${safe}"><title>Connexion…</title></head><body style="font-family:sans-serif;text-align:center;padding:48px">Connexion… <a href="${safe}">Continuer</a></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const ip = getClientIp(req);
  const saved = readSignedToken<OAuthState>('oauth', cookies().get(OAUTH_COOKIE)?.value);
  const failTo = (code: string) =>
    saved?.invite ? `/admin/invitation/${encodeURIComponent(saved.invite)}?error=${code}` : `/admin/login?error=${code}`;
  const fail = (code: string) => {
    const res = NextResponse.redirect(new URL(failTo(code), origin));
    res.cookies.set(OAUTH_COOKIE, '', { path: '/api/admin/oauth', maxAge: 0 });
    return res;
  };

  const limit = rateLimit({ key: 'admin-google', id: ip, windowMs: 15 * 60 * 1000, max: 10, blockMs: 15 * 60 * 1000 });
  if (!limit.allowed) return fail('google_failed');

  const params = req.nextUrl.searchParams;
  if (params.get('error')) return fail('google_cancelled');
  const code = params.get('code');
  if (!saved || !code || params.get('state') !== saved.state) return fail('google_failed');

  const identity = await exchangeCode(origin, code, saved);
  if ('error' in identity) return fail(identity.error === 'unverified_email' ? 'google_unverified' : 'google_failed');

  let userId: string;
  if (saved.invite) {
    const created = await acceptInviteWithGoogle(saved.invite, identity);
    if ('error' in created) return fail(created.status === 403 ? 'google_mismatch' : created.status === 409 ? 'google_exists' : 'google_invite');
    userId = created.userId;
  } else {
    const user = await prisma.adminUser.findUnique({ where: { email: identity.email } });
    if (!user || user.status !== 'active') {
      await logAdminAction({ userId: user?.id, action: 'login_failed', resource: 'auth', ip, details: `google: ${user ? 'account disabled' : 'no admin account'}` });
      return fail('google_unknown');
    }
    userId = user.id;
  }

  const user = await prisma.adminUser.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
  await logAdminAction({ userId: user.id, action: 'login', resource: 'auth', ip, details: saved.invite ? 'google (new account)' : 'google' });

  // Google has verified the address (and runs its own checks), so this counts
  // as a two-factor login for owners.
  const res = continueTo('/admin');
  res.cookies.set(SESSION_COOKIE, createAdminSession(user, { twoFactor: true }), sessionCookieOptions(req, SESSION_TTL_SECONDS));
  res.cookies.set(OAUTH_COOKIE, '', { path: '/api/admin/oauth', maxAge: 0 });
  return res;
}
