import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { prisma } from '@/lib/prisma';
import { LEGACY_ADMIN_ID } from '@/lib/adminRoles';
import { ALL_PERMISSIONS, canAny, type Permission } from '@/lib/permissions';
import { getRole } from '@/lib/roleStore';
import { logAdminAction } from '@/lib/auditLog';

export const SESSION_COOKIE = 'admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 8;

/** The signed-in admin, as the rest of the app sees them. */
export type AdminSessionUser = {
  id: string;
  email: string;
  name: string;
  /** Role key (built-in like "editor", or a custom/personal role's key) */
  role: string;
  roleName: string;
  /** The role's current permissions, loaded on every request */
  permissions: Permission[];
};

type SessionPayload = {
  /** AdminUser id */
  uid: string;
  /** AdminUser.sessionVersion when the session was created */
  sv: number;
  /** Expiry, in seconds since the epoch */
  exp: number;
  /** 1 when the session was opened after a two-factor code */
  m?: 1;
};

/** Roles that must confirm each password login with a code sent by email. */
export const TWO_FACTOR_ROLES: readonly string[] = ['owner'];

export function requiresTwoFactor(role: string): boolean {
  return (TWO_FACTOR_ROLES as readonly string[]).includes(role);
}

/**
 * Key that signs admin sessions. Falls back to ADMIN_PASSWORD, as the code did
 * before per-person accounts, so a deployment without ADMIN_SESSION_SECRET keeps
 * working. Setting ADMIN_SESSION_SECRET (long and random) is still recommended.
 */
export function signingSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
}

function sign(payload: string): string {
  return createHmac('sha256', signingSecret()).update(payload).digest('base64url');
}

export function createAdminSession(user: { id: string; sessionVersion: number }, options: { twoFactor?: boolean } = {}): string {
  if (!signingSecret()) throw new Error('ADMIN_SESSION_SECRET is not set');
  const payload: SessionPayload = {
    uid: user.id,
    sv: user.sessionVersion,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    ...(options.twoFactor ? { m: 1 as const } : {}),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${sign(encoded)}`;
}

/**
 * Transition from the old shared login (ADMIN_EMAIL / ADMIN_PASSWORD).
 *
 * The shared account keeps working, with owner rights, as long as no active
 * owner account exists, so the first owner can sign in and invite themself
 * from /admin/users. As soon as one active owner exists, the shared login is
 * refused and its open sessions stop working, without any other change.
 */
export async function legacyLoginAllowed(): Promise<boolean> {
  if (!process.env.ADMIN_EMAIL?.trim() || !process.env.ADMIN_PASSWORD) return false;
  const owners = await prisma.adminUser.count({ where: { role: 'owner', status: 'active' } });
  return owners === 0;
}

/** Checks the signature and expiry only. The account itself is checked in getAdminUser(). */
export function readSessionToken(value: string | undefined): SessionPayload | null {
  if (!value || !signingSecret()) return null;
  const [payload, signature, extra] = value.split('.');
  if (!payload || !signature || extra !== undefined) return null;

  const actual = Buffer.from(signature);
  const expected = Buffer.from(sign(payload));
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<SessionPayload>;
    if (typeof parsed.uid !== 'string' || typeof parsed.sv !== 'number' || typeof parsed.exp !== 'number') return null;
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return { uid: parsed.uid, sv: parsed.sv, exp: parsed.exp, ...(parsed.m === 1 ? { m: 1 as const } : {}) };
  } catch {
    return null;
  }
}

// ── Signed short-lived tokens ──────────────────────────────────────────────────
// Each kind is signed in its own domain ("2fa:", "oauth:"...), so one can never
// be used as another, nor as a session.

export function createSignedToken(domain: string, payload: Record<string, unknown>, ttlSeconds: number): string {
  if (!signingSecret()) throw new Error('ADMIN_SESSION_SECRET is not set');
  const encoded = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString('base64url');
  return `${encoded}.${createHmac('sha256', signingSecret()).update(`${domain}:${encoded}`).digest('base64url')}`;
}

export function readSignedToken<T extends Record<string, unknown>>(domain: string, value: string | undefined): (T & { exp: number }) | null {
  if (!value || !signingSecret()) return null;
  const [payload, signature, extra] = value.split('.');
  if (!payload || !signature || extra !== undefined) return null;
  const actual = Buffer.from(signature);
  const expected = Buffer.from(createHmac('sha256', signingSecret()).update(`${domain}:${payload}`).digest('base64url'));
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T & { exp?: unknown };
    if (typeof parsed.exp !== 'number' || parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return parsed as T & { exp: number };
  } catch {
    return null;
  }
}

// ── Two-factor step: a code sent by email ─────────────────────────────────────
// After a correct password, an owner gets this cookie instead of a session and
// receives a 6-digit code by email. The cookie only holds a keyed hash of the
// code (with a random nonce): the code can't be read or guessed offline from it.

export const TWO_FACTOR_COOKIE = 'admin_2fa';
export const TWO_FACTOR_TTL_SECONDS = 10 * 60;

/** iat: when the code was issued (ms). A login after that makes the code unusable. */
type TwoFactorPayload = { uid: string; sv: number; nonce: string; codeHash: string; iat: number };

function hashEmailCode(nonce: string, code: string): string {
  return createHmac('sha256', signingSecret()).update(`email-code:${nonce}:${code}`).digest('base64url');
}

/** A new 6-digit code and the token that can check it. */
export function createTwoFactorChallenge(user: { id: string; sessionVersion: number }): { code: string; token: string } {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const nonce = randomBytes(16).toString('base64url');
  const token = createSignedToken('2fa', { uid: user.id, sv: user.sessionVersion, nonce, codeHash: hashEmailCode(nonce, code), iat: Date.now() }, TWO_FACTOR_TTL_SECONDS);
  return { code, token };
}

export function readTwoFactorToken(value: string | undefined): (TwoFactorPayload & { exp: number }) | null {
  const parsed = readSignedToken<TwoFactorPayload>('2fa', value);
  if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.sv !== 'number' || typeof parsed.nonce !== 'string' || typeof parsed.codeHash !== 'string' || typeof parsed.iat !== 'number') return null;
  return parsed;
}

export function emailCodeMatches(token: TwoFactorPayload, typed: string): boolean {
  const code = typed.replace(/\s/g, '');
  if (!/^\d{6}$/.test(code)) return false;
  const actual = Buffer.from(hashEmailCode(token.nonce, code));
  const expected = Buffer.from(token.codeHash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Single source of truth for admin session validation.
 *
 * Returns the signed-in admin, or null when the cookie is missing, forged or
 * expired, the account is disabled, or the account's sessions were revoked
 * (sessionVersion changed since sign-in).
 *
 * The `/api/admin/**` routes are NOT protected by `src/middleware.ts`
 * (its matcher excludes `/api`), and the middleware only checks that the
 * cookie exists, so every admin route handler and page must call
 * `requireAdmin()` / `isAdmin()` / `getAdminUser()` before doing any work.
 */
export async function getAdminUser(): Promise<AdminSessionUser | null> {
  const session = readSessionToken(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return null;

  // Transition: the old shared account works only until a real owner exists.
  if (session.uid === LEGACY_ADMIN_ID) {
    if (!(await legacyLoginAllowed())) return null;
    return {
      id: LEGACY_ADMIN_ID,
      email: (process.env.ADMIN_EMAIL ?? '').toLowerCase().trim(),
      name: 'Ancien compte partagé',
      role: 'owner',
      roleName: 'Owner',
      permissions: [...ALL_PERMISSIONS],
    };
  }

  const user = await prisma.adminUser.findUnique({
    where: { id: session.uid },
    select: { id: true, email: true, name: true, role: true, status: true, sessionVersion: true },
  });
  if (!user || user.status !== 'active' || user.sessionVersion !== session.sv) {
    return null;
  }
  // Owners must have confirmed this login with a code: older sessions opened
  // with the password alone stop working.
  if (requiresTwoFactor(user.role) && session.m !== 1) return null;
  // Current permissions of the role: an edit by an owner applies right away.
  const role = await getRole(user.role);
  if (!role) return null;
  return { id: user.id, email: user.email, name: user.name, role: role.key, roleName: role.name, permissions: role.permissions };
}

export async function isAdmin(): Promise<boolean> {
  return (await getAdminUser()) !== null;
}

/**
 * Returns a 401 NextResponse if the request is not authenticated as admin,
 * otherwise returns null and the caller can continue.
 *
 * Usage:
 *   const unauth = await requireAdmin();
 *   if (unauth) return unauth;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

type Authorization =
  | { user: AdminSessionUser; response: null }
  | { user: null; response: NextResponse };

/**
 * Checks the session and one permission. 401 without a valid session,
 * 403 when the role lacks the permission (the attempt is audit-logged).
 *
 *   const { user, response } = await authorize('blog:publish');
 *   if (response) return response;
 */
export async function authorize(permission: Permission | readonly Permission[]): Promise<Authorization> {
  const user = await getAdminUser();
  if (!user) {
    return { user: null, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  const wanted = typeof permission === 'string' ? [permission] : permission;
  if (!canAny(user, wanted)) {
    await logAdminAction({ userId: user.id, action: 'forbidden', resource: wanted[0].split(':')[0], details: wanted.join(' | ') });
    return { user: null, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { user, response: null };
}

/**
 * Route guard: returns a 401/403 response to send back, or null to continue.
 * Pass a list to accept any one of several permissions.
 *
 *   const unauthorized = await requirePermission('blog:write');
 *   if (unauthorized) return unauthorized;
 */
export async function requirePermission(permission: Permission | readonly Permission[]): Promise<NextResponse | null> {
  return (await authorize(permission)).response;
}

/** Cookie options shared by login and logout. */
export function sessionCookieOptions(req: Request, maxAge: number) {
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const secure = forwardedProto ? forwardedProto === 'https' : new URL(req.url).protocol === 'https:';
  return {
    httpOnly: true,
    secure,
    // Strict prevents the cookie from being sent on cross-site requests,
    // which neutralises CSRF on every admin-only mutation.
    sameSite: 'strict' as const,
    maxAge,
    path: '/',
  };
}
