import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

type Row = {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  passwordHash: string | null;
  sessionVersion: number;
  lastLoginAt: Date | null;
};
type InviteRow = { id: string; email: string; role: string; tokenHash: string; acceptedAt: Date | null; revokedAt: Date | null; expiresAt: Date };

const state = vi.hoisted(() => {
  process.env.ADMIN_SESSION_SECRET = 'two-factor-test-secret-0123456789abcdef';
  return { users: [] as Row[], invites: [] as InviteRow[], jar: new Map<string, string>(), sentCodes: [] as string[], emailWorks: true };
});

vi.mock('next/headers', () => ({
  cookies: () => ({ get: (name: string) => (state.jar.has(name) ? { value: state.jar.get(name) } : undefined) }),
}));

vi.mock('@/lib/adminLoginEmails', () => ({
  maskEmail: (email: string) => email,
  sendLoginCodeEmail: async ({ code }: { code: string }) => {
    state.sentCodes.push(code);
    return state.emailWorks;
  },
}));

vi.mock('@/lib/prisma', () => {
  const find = (where: { id?: string; email?: string }) =>
    state.users.find((u) => (where.id ? u.id === where.id : u.email === where.email)) ?? null;
  const adminUser = {
    findUnique: async ({ where }: { where: { id?: string; email?: string } }) => find(where),
    update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => Object.assign(find(where)!, data),
    create: async ({ data }: { data: Omit<Row, 'id' | 'status' | 'sessionVersion' | 'lastLoginAt'> }) => {
      const row: Row = { id: `u${state.users.length + 1}`, status: 'active', sessionVersion: 1, lastLoginAt: null, ...data };
      state.users.push(row);
      return row;
    },
    count: async () => state.users.filter((u) => u.role === 'owner' && u.status === 'active').length,
  };
  const adminInvite = {
    findUnique: async ({ where }: { where: { tokenHash: string } }) => state.invites.find((i) => i.tokenHash === where.tokenHash) ?? null,
    updateMany: async ({ where, data }: { where: { id: string }; data: Partial<InviteRow> }) => {
      const invite = state.invites.find((i) => i.id === where.id && !i.acceptedAt);
      if (!invite) return { count: 0 };
      Object.assign(invite, data);
      return { count: 1 };
    },
  };
  return {
    prisma: {
      adminUser,
      adminInvite,
      adminAuditLog: { create: async () => ({}) },
      $transaction: (fn: (tx: unknown) => unknown) => fn({ adminUser, adminInvite }),
    },
  };
});

import { createHash } from 'crypto';
import { POST as login } from '../login/route';
import { POST as verify } from './verify/route';
import { POST as resend } from './resend/route';
import { GET as googleCallback } from '../oauth/google/callback/route';
import { getAdminUser, createAdminSession, createSignedToken, SESSION_COOKIE, TWO_FACTOR_COOKIE } from '@/lib/adminAuth';
import { OAUTH_COOKIE } from '@/lib/googleOAuth';
import { hashPassword } from '@/lib/password';

const PASSWORD = 'a-long-test-password';
let passwordHash = '';

function request(path: string, body?: unknown): NextRequest {
  return new NextRequest(`https://example.test${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `203.0.113.${Math.floor(Math.random() * 200)}` },
  });
}

/** Copies the cookies a response sets into the jar, like a browser. */
function keepCookies(res: Response) {
  res.headers.forEach((value, name) => {
    if (name !== 'set-cookie') return;
    for (const part of value.split(/,(?=\s*[a-z_]+=)/i)) {
      const [pair, ...attrs] = part.trim().split(';');
      const [key, val] = pair.split('=');
      if (attrs.some((a: string) => /max-age=0/i.test(a)) || val === '') state.jar.delete(key);
      else state.jar.set(key, val);
    }
  });
}

function addUser(overrides: Partial<Row>): Row {
  const row: Row = { id: `u${state.users.length + 1}`, email: 'owner@example.invalid', name: 'Owner', role: 'owner', status: 'active', passwordHash, sessionVersion: 1, lastLoginAt: null, ...overrides };
  state.users.push(row);
  return row;
}

const lastCode = () => state.sentCodes[state.sentCodes.length - 1];

describe('owners confirm password logins with an emailed code', () => {
  beforeAll(async () => {
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(() => {
    state.users = [];
    state.invites = [];
    state.jar.clear();
    state.sentCodes = [];
    state.emailWorks = true;
  });

  it('sends a code to an owner and opens the session only with it', async () => {
    const owner = addUser({});
    const res = await login(request('/api/admin/login', { email: owner.email, password: PASSWORD }));
    expect(await res.json()).toMatchObject({ success: true, twoFactor: 'email' });
    keepCookies(res);
    expect(state.jar.has(SESSION_COOKIE)).toBe(false);
    expect(lastCode()).toMatch(/^\d{6}$/);

    const ok = await verify(request('/api/admin/two-factor/verify', { code: lastCode() }));
    expect(ok.status).toBe(200);
    keepCookies(ok);
    expect(state.jar.has(TWO_FACTOR_COOKIE)).toBe(false);
    expect(await getAdminUser()).toMatchObject({ id: owner.id, role: 'owner' });
  });

  it('refuses a wrong code', async () => {
    const owner = addUser({});
    keepCookies(await login(request('/api/admin/login', { email: owner.email, password: PASSWORD })));
    const wrong = lastCode() === '000000' ? '111111' : '000000';
    expect((await verify(request('/api/admin/two-factor/verify', { code: wrong }))).status).toBe(401);
    expect(state.jar.has(SESSION_COOKIE)).toBe(false);
  });

  it('accepts a code only once', async () => {
    const owner = addUser({});
    keepCookies(await login(request('/api/admin/login', { email: owner.email, password: PASSWORD })));
    const codeCookie = state.jar.get(TWO_FACTOR_COOKIE)!;
    const code = lastCode();
    expect((await verify(request('/api/admin/two-factor/verify', { code }))).status).toBe(200);
    state.jar.set(TWO_FACTOR_COOKIE, codeCookie);
    expect((await verify(request('/api/admin/two-factor/verify', { code }))).status).toBe(401);
  });

  it('sends a new code on request; the previous one stops working', async () => {
    const owner = addUser({});
    keepCookies(await login(request('/api/admin/login', { email: owner.email, password: PASSWORD })));
    const first = lastCode();
    keepCookies(await resend(request('/api/admin/two-factor/resend', {})));
    const second = lastCode();
    if (first !== second) expect((await verify(request('/api/admin/two-factor/verify', { code: first }))).status).toBe(401);
    expect((await verify(request('/api/admin/two-factor/verify', { code: second }))).status).toBe(200);
  });

  it('says so when the email can not be sent', async () => {
    const owner = addUser({});
    state.emailWorks = false;
    const res = await login(request('/api/admin/login', { email: owner.email, password: PASSWORD }));
    expect(res.status).toBe(503);
  });

  it('refuses the code step without a correct password first', async () => {
    addUser({});
    expect((await verify(request('/api/admin/two-factor/verify', { code: '123456' }))).status).toBe(401);
    expect((await resend(request('/api/admin/two-factor/resend', {}))).status).toBe(401);
  });

  it('lets other roles in with the password alone', async () => {
    addUser({ email: 'editor@example.invalid', role: 'editor' });
    const res = await login(request('/api/admin/login', { email: 'editor@example.invalid', password: PASSWORD }));
    expect(await res.json()).toEqual({ success: true });
    expect(state.sentCodes).toHaveLength(0);
  });

  it('refuses an owner session opened without the second step', async () => {
    const owner = addUser({});
    state.jar.set(SESSION_COOKIE, createAdminSession(owner));
    expect(await getAdminUser()).toBeNull();
  });

  it('never accepts the code-step cookie as a session', async () => {
    const owner = addUser({});
    keepCookies(await login(request('/api/admin/login', { email: owner.email, password: PASSWORD })));
    state.jar.set(SESSION_COOKIE, state.jar.get(TWO_FACTOR_COOKIE)!);
    expect(await getAdminUser()).toBeNull();
  });
});

describe('sign in with Google', () => {
  const CLIENT_ID = 'test-client.apps.googleusercontent.com';
  const oauth = { state: 'state-123', verifier: 'verifier-123', nonce: 'nonce-123' };

  function idToken(claims: Record<string, unknown>) {
    const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
    return `${part({ alg: 'RS256' })}.${part({ iss: 'https://accounts.google.com', aud: CLIENT_ID, exp: Math.floor(Date.now() / 1000) + 300, nonce: oauth.nonce, email_verified: true, ...claims })}.sig`;
  }
  function googleReturns(claims: Record<string, unknown>) {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ id_token: idToken(claims) }), { status: 200 })));
  }
  function startedWith(extra: Record<string, unknown> = {}) {
    state.jar.set(OAUTH_COOKIE, createSignedToken('oauth', { ...oauth, ...extra }, 600));
  }
  const callback = (query = `code=abc&state=${oauth.state}`) => googleCallback(request(`/api/admin/oauth/google/callback?${query}`));

  beforeEach(() => {
    state.users = [];
    state.invites = [];
    state.jar.clear();
    vi.stubEnv('GOOGLE_CLIENT_ID', CLIENT_ID);
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'secret');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    process.env.ADMIN_SESSION_SECRET = 'two-factor-test-secret-0123456789abcdef';
  });

  it('signs in an existing account, owner included, without an email code', async () => {
    const owner = addUser({ email: 'ryan@example.invalid' });
    startedWith();
    googleReturns({ email: 'Ryan@Example.invalid' });
    const res = await callback();
    expect(res.status).toBe(200);
    keepCookies(res);
    expect(await getAdminUser()).toMatchObject({ id: owner.id });
  });

  it('refuses an address with no admin account', async () => {
    startedWith();
    googleReturns({ email: 'stranger@example.invalid' });
    const res = await callback();
    expect(res.headers.get('location')).toContain('error=google_unknown');
  });

  it('refuses a forged state or a token for another app', async () => {
    addUser({ email: 'ryan@example.invalid' });
    startedWith();
    googleReturns({ email: 'ryan@example.invalid' });
    expect((await callback('code=abc&state=forged')).headers.get('location')).toContain('error=google_failed');
    startedWith();
    googleReturns({ email: 'ryan@example.invalid', aud: 'another-app' });
    expect((await callback()).headers.get('location')).toContain('error=google_failed');
  });

  it('refuses an unverified Google address', async () => {
    addUser({ email: 'ryan@example.invalid' });
    startedWith();
    googleReturns({ email: 'ryan@example.invalid', email_verified: false });
    expect((await callback()).headers.get('location')).toContain('error=google_unverified');
  });

  it('creates an invited account, only for the invited address', async () => {
    const token = 'invite-token';
    state.invites.push({ id: 'i1', email: 'nelly@example.invalid', role: 'editor', tokenHash: createHash('sha256').update(token).digest('hex'), acceptedAt: null, revokedAt: null, expiresAt: new Date(Date.now() + 3600_000) });

    startedWith({ invite: token });
    googleReturns({ email: 'someone-else@example.invalid', name: 'Someone' });
    expect((await callback()).headers.get('location')).toContain('error=google_mismatch');
    expect(state.users).toHaveLength(0);

    startedWith({ invite: token });
    googleReturns({ email: 'nelly@example.invalid', name: 'Nelly Ateba' });
    const res = await callback();
    expect(res.status).toBe(200);
    expect(state.users).toMatchObject([{ email: 'nelly@example.invalid', name: 'Nelly Ateba', role: 'editor', passwordHash: null }]);
  });
});
