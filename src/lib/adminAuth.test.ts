import { createHmac } from 'crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/prisma', () => ({ prisma: {} }));

import { createAdminSession, readSessionToken } from './adminAuth';

const SECRET = 'test-secret-that-is-long-enough-0123456789';

function signed(payload: object, secret = SECRET): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${createHmac('sha256', secret).update(encoded).digest('base64url')}`;
}

describe('admin session token', () => {
  beforeEach(() => vi.stubEnv('ADMIN_SESSION_SECRET', SECRET));
  afterEach(() => vi.unstubAllEnvs());

  it('round-trips the user id and session version', () => {
    const token = createAdminSession({ id: 'user-1', sessionVersion: 3 });
    expect(readSessionToken(token)).toMatchObject({ uid: 'user-1', sv: 3 });
  });

  it('rejects a token signed with another secret', () => {
    const exp = Math.floor(Date.now() / 1000) + 60;
    expect(readSessionToken(signed({ uid: 'user-1', sv: 1, exp }, 'another-secret'))).toBeNull();
  });

  it('rejects a token whose payload was edited', () => {
    const [, signature] = createAdminSession({ id: 'user-1', sessionVersion: 1 }).split('.');
    const forged = Buffer.from(JSON.stringify({ uid: 'owner-id', sv: 1, exp: 9999999999 })).toString('base64url');
    expect(readSessionToken(`${forged}.${signature}`)).toBeNull();
  });

  it('rejects an expired token', () => {
    expect(readSessionToken(signed({ uid: 'user-1', sv: 1, exp: Math.floor(Date.now() / 1000) - 1 }))).toBeNull();
  });

  it('rejects the old shared-account format, which had no user id', () => {
    expect(readSessionToken(signed({ exp: Math.floor(Date.now() / 1000) + 60 }))).toBeNull();
  });

  it('falls back to ADMIN_PASSWORD when ADMIN_SESSION_SECRET is missing', () => {
    vi.stubEnv('ADMIN_SESSION_SECRET', '');
    vi.stubEnv('ADMIN_PASSWORD', 'fallback-password');
    const token = createAdminSession({ id: 'user-1', sessionVersion: 1 });
    expect(readSessionToken(token)).toMatchObject({ uid: 'user-1' });
  });

  it('rejects everything when no secret is configured', () => {
    const token = createAdminSession({ id: 'user-1', sessionVersion: 1 });
    vi.stubEnv('ADMIN_SESSION_SECRET', '');
    vi.stubEnv('ADMIN_PASSWORD', '');
    expect(readSessionToken(token)).toBeNull();
    expect(() => createAdminSession({ id: 'user-1', sessionVersion: 1 })).toThrow();
  });

  it('rejects missing and malformed cookies', () => {
    expect(readSessionToken(undefined)).toBeNull();
    expect(readSessionToken('')).toBeNull();
    expect(readSessionToken('abc')).toBeNull();
    expect(readSessionToken('a.b.c')).toBeNull();
  });
});
