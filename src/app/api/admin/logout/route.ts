import { NextResponse } from 'next/server';
import { getAdminUser, sessionCookieOptions, SESSION_COOKIE } from '@/lib/adminAuth';
import { getClientIp } from '@/lib/rateLimit';
import { logAdminAction } from '@/lib/auditLog';

export async function POST(req: Request) {
  const user = await getAdminUser();
  if (user) {
    await logAdminAction({ userId: user.id, action: 'logout', resource: 'auth', ip: getClientIp(req) });
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, '', sessionCookieOptions(req, 0));
  return res;
}
