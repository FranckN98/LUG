import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import QRCode from 'qrcode';
import { prisma } from '@/lib/prisma';
import { readTwoFactorToken, TWO_FACTOR_COOKIE } from '@/lib/adminAuth';
import { generateTotpSecret, otpauthUri } from '@/lib/totp';

export const dynamic = 'force-dynamic';

/**
 * Two-factor setup, after a correct password (no session yet). Returns the QR
 * code to scan with an authenticator app. The QR code is drawn here, on the
 * server: the secret is never sent to an outside service. The secret is kept
 * until it is confirmed with a first code (POST /api/admin/two-factor/verify).
 */
export async function GET() {
  const pending = readTwoFactorToken(cookies().get(TWO_FACTOR_COOKIE)?.value);
  if (!pending || pending.mode !== 'setup') {
    return NextResponse.json({ error: 'Session expirée. Reconnectez-vous.' }, { status: 401 });
  }

  const user = await prisma.adminUser.findUnique({ where: { id: pending.uid } });
  if (!user || user.status !== 'active' || user.sessionVersion !== pending.sv || user.totpEnabledAt) {
    return NextResponse.json({ error: 'Session expirée. Reconnectez-vous.' }, { status: 401 });
  }

  // Reuse a secret that was generated but not confirmed yet, so reloading the
  // page doesn't invalidate a QR code that was already scanned.
  let secret = user.totpSecret;
  if (!secret) {
    secret = generateTotpSecret();
    await prisma.adminUser.update({ where: { id: user.id }, data: { totpSecret: secret, totpLastStep: null } });
  }

  const uri = otpauthUri(secret, user.email);
  const qrDataUrl = await QRCode.toDataURL(uri, { margin: 1, width: 240, errorCorrectionLevel: 'M' });

  return NextResponse.json(
    { qrDataUrl, uri, secret: secret.replace(/(.{4})/g, '$1 ').trim(), account: user.email },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
