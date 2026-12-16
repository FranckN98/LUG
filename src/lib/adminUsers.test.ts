import { beforeEach, describe, expect, it, vi } from 'vitest';

type Row = { id: string; role: string; status: string; sessionVersion: number };
const db = vi.hoisted(() => ({ users: [] as Row[] }));

vi.mock('@/lib/prisma', () => {
  const adminUser = {
    findUnique: async ({ where }: { where: { id: string } }) => db.users.find((u) => u.id === where.id) ?? null,
    count: async ({ where }: { where: { role: string; status: string } }) =>
      db.users.filter((u) => u.role === where.role && u.status === where.status).length,
    update: async ({ where, data }: { where: { id: string }; data: { role: string; status: string } }) => {
      const user = db.users.find((u) => u.id === where.id)!;
      Object.assign(user, { role: data.role, status: data.status, sessionVersion: user.sessionVersion + 1 });
      return user;
    },
    delete: async ({ where }: { where: { id: string } }) => {
      db.users = db.users.filter((u) => u.id !== where.id);
      return {};
    },
  };
  return { prisma: { $transaction: (fn: (tx: unknown) => unknown) => fn({ adminUser }) } };
});

import { changeAdminUser, deleteAdminUser } from './adminUsers';

const user = (id: string, role: string, status = 'active'): Row => ({ id, role, status, sessionVersion: 1 });

describe('changeAdminUser', () => {
  beforeEach(() => {
    db.users = [user('franck', 'owner'), user('ryan', 'owner'), user('dani', 'admin')];
  });

  it('refuses to demote an owner when only 2 are active', async () => {
    const result = await changeAdminUser('ryan', 'franck', { role: 'admin' });
    expect(result).toMatchObject({ status: 409 });
    expect(db.users[0]).toMatchObject({ role: 'owner', status: 'active', sessionVersion: 1 });
  });

  it('refuses to disable an owner when only 2 are active', async () => {
    expect(await changeAdminUser('ryan', 'franck', { status: 'disabled' })).toMatchObject({ status: 409 });
  });

  it('allows it once a third owner exists', async () => {
    db.users.push(user('third', 'owner'));
    expect(await changeAdminUser('ryan', 'franck', { role: 'admin' })).toMatchObject({ ok: true });
  });

  it('ignores disabled owners in the count', async () => {
    db.users.push(user('former', 'owner', 'disabled'));
    expect(await changeAdminUser('ryan', 'franck', { status: 'disabled' })).toMatchObject({ status: 409 });
  });

  it('refuses changes to your own account', async () => {
    db.users.push(user('third', 'owner'));
    expect(await changeAdminUser('ryan', 'ryan', { role: 'admin' })).toMatchObject({ status: 400 });
  });

  it('changes other roles and signs the person out', async () => {
    expect(await changeAdminUser('ryan', 'dani', { role: 'editor' })).toMatchObject({ ok: true });
    expect(db.users[2]).toMatchObject({ role: 'editor', sessionVersion: 2 });
  });

  it('rejects unknown roles and statuses', async () => {
    expect(await changeAdminUser('ryan', 'dani', { role: 'superuser' as never })).toMatchObject({ status: 400 });
    expect(await changeAdminUser('ryan', 'dani', { status: 'deleted' as never })).toMatchObject({ status: 400 });
  });

  it('deletes an account, but not your own', async () => {
    expect(await deleteAdminUser('ryan', 'ryan')).toMatchObject({ status: 400 });
    expect(await deleteAdminUser('ryan', 'dani')).toMatchObject({ ok: true, deleted: { role: 'admin' } });
    expect(db.users.map((u) => u.id)).toEqual(['franck', 'ryan']);
  });

  it('refuses to delete an owner when only 2 are active', async () => {
    expect(await deleteAdminUser('ryan', 'franck')).toMatchObject({ status: 409 });
    db.users.push(user('third', 'owner'));
    expect(await deleteAdminUser('ryan', 'franck')).toMatchObject({ ok: true });
  });
});
