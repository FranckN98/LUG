import { NextRequest, NextResponse } from 'next/server';
import { createSignedToken } from '@/lib/adminAuth';
import { authorizationUrl, googleLoginEnabled, newOAuthState, OAUTH_COOKIE, OAUTH_TTL_SECONDS } from '@/lib/googleOAuth';

export const dynamic = 'force-dynamic';

/** Sends the person to Google. ?invite=<token> when creating an account from an invitation. */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  if (!googleLoginEnabled()) return NextResponse.redirect(new URL('/admin/login?error=google_off', origin));

  const invite = req.nextUrl.searchParams.get('invite') ?? undefined;
  const state = newOAuthState(invite && invite.length <= 100 ? invite : undefined);
  const res = NextResponse.redirect(authorizationUrl(origin, state));
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  res.cookies.set(OAUTH_COOKIE, createSignedToken('oauth', state, OAUTH_TTL_SECONDS), {
    httpOnly: true,
    secure: forwardedProto ? forwardedProto === 'https' : req.nextUrl.protocol === 'https:',
    // Lax, not Strict: the cookie must come back with Google's redirect.
    sameSite: 'lax',
    maxAge: OAUTH_TTL_SECONDS,
    path: '/api/admin/oauth',
  });
  return res;
}
