import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

type Row = {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  passwordHash: string;
  sessionVersion: number;
  totpSecret: string | null;
  totpEnabledAt: Date | null;
  totpLastStep: number | null;
  lastLoginAt: Date | null;
};

const state = vi.hoisted(() => {
  process.env.ADMIN_SESSION_SECRET = 'two-factor-test-secret-0123456789abcdef';
  return { users: [] as Row[], jar: new Map<string, string>() };
});

vi.mock('next/headers', () => ({
  cookies: () => ({ get: (name: string) => (state.jar.has(name) ? { value: state.jar.get(name) } : undefined) }),
}));

vi.mock('@/lib/prisma', () => {
  const find = (where: { id?: string; email?: string }) =>
    state.users.find((u) => (where.id ? u.id === where.id : u.email === where.email)) ?? null;
  return {
    prisma: {
      adminUser: {
        findUnique: async ({ where }: { where: { id?: string; email?: string } }) => find(where),
        update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => Object.assign(find(where)!, data),
        updateMany: async ({ where, data }: { where: { id: string; OR: Array<{ totpLastStep: null | { lt: number } }> }; data: Partial<Row> }) => {
          const user = find(where);
          const ok = user && (user.totpLastStep === null || user.totpLastStep < (data.totpLastStep as number));
          if (!ok) return { count: 0 };
          Object.assign(user, data);
          return { count: 1 };
        },
        count: async () => state.users.filter((u) => u.role === 'owner' && u.status === 'active').length,
      },
      adminAuditLog: { create: async () => ({}) },
    },
  };
});

import { POST as login } from '../login/route';
import { GET as setup } from './setup/route';
import { POST as verify } from './verify/route';
import { getAdminUser, createAdminSession, SESSION_COOKIE, TWO_FACTOR_COOKIE } from '@/lib/adminAuth';
import { hashPassword } from '@/lib/password';
import { currentStep, totpCode } from '@/lib/totp';

const PASSWORD = 'a-long-test-password';
let passwordHash = '';

function request(path: string, body?: unknown, ip = '203.0.113.' + Math.floor(Math.random() * 200)): NextRequest {
  return new NextRequest(`https://example.test${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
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
  const row: Row = {
    id: `u${state.users.length + 1}`,
    email: 'owner@example.invalid',
    name: 'Owner',
    role: 'owner',
    status: 'active',
    passwordHash,
    sessionVersion: 1,
    totpSecret: null,
    totpEnabledAt: null,
    totpLastStep: null,
    lastLoginAt: null,
    ...overrides,
  };
  state.users.push(row);
  return row;
}

describe('two-factor login for owners', () => {
  beforeAll(async () => {
    passwordHash = await hashPassword(PASSWORD);
  });
  beforeEach(() => {
    state.users = [];
    state.jar.clear();
  });

  it('sends an owner without two-factor to the setup step, without a session', async () => {
    addUser({});
    const res = await login(request('/api/admin/login', { email: 'owner@example.invalid', password: PASSWORD }));
    expect(await res.json()).toMatchObject({ success: true, twoFactor: 'setup' });
    keepCookies(res);
    expect(state.jar.has(SESSION_COOKIE)).toBe(false);
    expect(state.jar.has(TWO_FACTOR_COOKIE)).toBe(true);
  });

  it('sets up with the QR code, then opens a session with the first code', async () => {
    const owner = addUser({});
    keepCookies(await login(request('/api/admin/login', { email: owner.email, password: PASSWORD })));

    const setupRes = await setup();
    const info = await setupRes.json();
    expect(info.qrDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(info.uri).toContain('otpauth://totp/');
    expect(owner.totpSecret).toBeTruthy();
    expect(owner.totpEnabledAt).toBeNull();

    const res = await verify(request('/api/admin/two-factor/verify', { code: totpCode(owner.totpSecret!, currentStep()) }));
    expect(res.status).toBe(200);
    keepCookies(res);
    expect(owner.totpEnabledAt).toBeInstanceOf(Date);
    expect(state.jar.has(TWO_FACTOR_COOKIE)).toBe(false);
    expect(await getAdminUser()).toMatchObject({ id: owner.id, role: 'owner' });
  });

  it('asks an owner with two-factor for a code, and refuses a wrong one', async () => {
    const owner = addUser({ totpSecret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', totpEnabledAt: new Date() });
    const res = await login(request('/api/admin/login', { email: owner.email, password: PASSWORD }));
    expect(await res.json()).toMatchObject({ twoFactor: 'verify' });
    keepCookies(res);

    const wrong = await verify(request('/api/admin/two-factor/verify', { code: '000000' === totpCode(owner.totpSecret!, currentStep()) ? '111111' : '000000' }));
    expect(wrong.status).toBe(401);
    expect(state.jar.has(SESSION_COOKIE)).toBe(false);

    const right = await verify(request('/api/admin/two-factor/verify', { code: totpCode(owner.totpSecret!, currentStep()) }));
    expect(right.status).toBe(200);
  });

  it('refuses a code that was already used', async () => {
    const owner = addUser({ totpSecret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', totpEnabledAt: new Date() });
    const code = totpCode(owner.totpSecret!, currentStep());
    keepCookies(await login(request('/api/admin/login', { email: owner.email, password: PASSWORD })));
    expect((await verify(request('/api/admin/two-factor/verify', { code }))).status).toBe(200);

    keepCookies(await login(request('/api/admin/login', { email: owner.email, password: PASSWORD })));
    expect((await verify(request('/api/admin/two-factor/verify', { code }))).status).toBe(401);
  });

  it('refuses the code step without a correct password first', async () => {
    addUser({ totpSecret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', totpEnabledAt: new Date() });
    expect((await verify(request('/api/admin/two-factor/verify', { code: '123456' }))).status).toBe(401);
    expect((await setup()).status).toBe(401);
  });

  it('lets other roles in with the password alone', async () => {
    addUser({ email: 'editor@example.invalid', role: 'editor' });
    const res = await login(request('/api/admin/login', { email: 'editor@example.invalid', password: PASSWORD }));
    expect(await res.json()).toEqual({ success: true });
    keepCookies(res);
    expect(await getAdminUser()).toMatchObject({ role: 'editor' });
  });

  it('refuses an owner session opened without a code (opened before this change)', async () => {
    const owner = addUser({ totpSecret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', totpEnabledAt: new Date() });
    state.jar.set(SESSION_COOKIE, createAdminSession(owner));
    expect(await getAdminUser()).toBeNull();
    state.jar.set(SESSION_COOKIE, createAdminSession(owner, { twoFactor: true }));
    expect(await getAdminUser()).toMatchObject({ id: owner.id });
  });

  it('never accepts the code-step cookie as a session', async () => {
    const owner = addUser({});
    keepCookies(await login(request('/api/admin/login', { email: owner.email, password: PASSWORD })));
    state.jar.set(SESSION_COOKIE, state.jar.get(TWO_FACTOR_COOKIE)!);
    expect(await getAdminUser()).toBeNull();
  });
});
