import { NextRequest, NextResponse } from 'next/server';
import { acceptInvite } from '@/lib/adminInvites';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

/**
 * Public: creates an admin account from an invitation link. No session is
 * needed; the single-use token from the emailed link is the credential.
 * The email and role come from the invitation, never from the request.
 */
export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  const limit = rateLimit({
    key: 'admin-invite-accept',
    id: getClientIp(req),
    windowMs: 15 * 60 * 1000,
    max: 10,
    blockMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Trop de tentatives. Réessayez plus tard.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  const body = (await req.json().catch(() => ({}))) as { name?: unknown; password?: unknown; passwordConfirm?: unknown };
  const result = await acceptInvite(params.token, {
    name: body.name,
    password: body.password,
    passwordConfirm: body.passwordConfirm,
  });
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, email: result.email });
}
