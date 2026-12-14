import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => {
  process.env.ADMIN_SESSION_SECRET = 'legacy-test-secret-0123456789abcdef';
  return { cookie: '', owners: 0 };
});

vi.mock('next/headers', () => ({ cookies: () => ({ get: () => ({ value: state.cookie }) }) }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    adminUser: { count: async () => state.owners, findUnique: async () => null },
    adminAuditLog: { create: async () => ({}) },
  },
}));

import { createAdminSession, getAdminUser, legacyLoginAllowed } from './adminAuth';
import { LEGACY_ADMIN_ID, storedUserId } from './adminRoles';

describe('old shared login during the transition', () => {
  beforeEach(() => {
    state.owners = 0;
    process.env.ADMIN_EMAIL = 'Shared@Example.invalid';
    process.env.ADMIN_PASSWORD = 'shared-password';
    state.cookie = createAdminSession({ id: LEGACY_ADMIN_ID, sessionVersion: 0 });
  });

  it('is allowed, with owner rights, while no owner account exists', async () => {
    expect(await legacyLoginAllowed()).toBe(true);
    expect(await getAdminUser()).toMatchObject({ id: LEGACY_ADMIN_ID, role: 'owner', email: 'shared@example.invalid' });
  });

  it('stops, including open sessions, once an owner account exists', async () => {
    state.owners = 1;
    expect(await legacyLoginAllowed()).toBe(false);
    expect(await getAdminUser()).toBeNull();
  });

  it('is off when the shared credentials are not configured', async () => {
    delete process.env.ADMIN_PASSWORD;
    expect(await legacyLoginAllowed()).toBe(false);
    expect(await getAdminUser()).toBeNull();
  });

  it('is never stored as a user id in the database', () => {
    expect(storedUserId(LEGACY_ADMIN_ID)).toBeNull();
    expect(storedUserId('real-user')).toBe('real-user');
    expect(storedUserId(undefined)).toBeNull();
  });
});
