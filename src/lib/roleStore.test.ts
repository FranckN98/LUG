import { beforeEach, describe, expect, it, vi } from 'vitest';

type RoleRow = { id: string; key: string; name: string; description: string; permissions: string; isSystem: boolean; personalForEmail: string | null; createdAt: Date };
type UserRow = { id: string; email: string; role: string; status: string; sessionVersion: number };

const db = vi.hoisted(() => ({ roles: [] as RoleRow[], users: [] as UserRow[] }));

vi.mock('@/lib/prisma', () => {
  const adminRoleRecord = {
    findUnique: async ({ where }: { where: { key: string } }) => db.roles.find((r) => r.key === where.key) ?? null,
    findMany: async () => [...db.roles],
    create: async ({ data }: { data: Omit<RoleRow, 'id' | 'createdAt'> }) => {
      const row = { id: `r${db.roles.length}`, createdAt: new Date(), ...data };
      db.roles.push(row);
      return row;
    },
    upsert: async ({ where, update, create }: { where: { key: string }; update: Partial<RoleRow>; create: Omit<RoleRow, 'id' | 'createdAt'> }) => {
      const row = db.roles.find((r) => r.key === where.key);
      if (row) return Object.assign(row, update);
      const created = { id: `r${db.roles.length}`, createdAt: new Date(), ...create };
      db.roles.push(created);
      return created;
    },
    deleteMany: async ({ where }: { where: { key: string } }) => {
      db.roles = db.roles.filter((r) => r.key !== where.key);
      return { count: 1 };
    },
  };
  const adminUser = {
    findUnique: async ({ where }: { where: { id: string } }) => db.users.find((u) => u.id === where.id) ?? null,
    update: async ({ where, data }: { where: { id: string }; data: Partial<UserRow> }) => Object.assign(db.users.find((u) => u.id === where.id)!, data),
    count: async ({ where }: { where: { role: string; status?: string } }) =>
      db.users.filter((u) => u.role === where.role && (!where.status || u.status === where.status)).length,
  };
  return {
    prisma: {
      adminRoleRecord,
      adminUser,
      adminInvite: { count: async () => 0 },
      $transaction: (fn: (tx: unknown) => unknown) => fn({ adminUser }),
    },
  };
});

import { createRole, deleteRole, getRole, listRoles, updateRole } from './roleStore';
import { changeAdminUser, setUserPermissions } from './adminUsers';
import { can } from './permissions';

describe('roles edited by owners', () => {
  beforeEach(() => {
    db.roles = [];
    db.users = [
      { id: 'owner-1', email: 'owner@example.invalid', role: 'owner', status: 'active', sessionVersion: 1 },
      { id: 'nelly', email: 'nelly@example.invalid', role: 'editor', status: 'active', sessionVersion: 1 },
      { id: 'dani', email: 'dani@example.invalid', role: 'editor', status: 'active', sessionVersion: 1 },
    ];
  });

  it('lists the built-in roles before anyone edits them', async () => {
    const keys = (await listRoles()).map((r) => r.key);
    expect(keys).toEqual(['owner', 'admin', 'events', 'partnerships', 'editor']);
    expect((await getRole('editor'))?.permissions).toContain('blog:publish');
  });

  it('applies an edited built-in role instead of its defaults', async () => {
    await updateRole('editor', { permissions: ['ticketing:read'] });
    const editor = await getRole('editor');
    expect(editor?.permissions).toEqual(['ticketing:read']);
    expect(can({ role: 'editor', permissions: editor!.permissions }, 'ticketing:read')).toBe(true);
    expect(can({ role: 'editor', permissions: editor!.permissions }, 'blog:publish')).toBe(false);
  });

  it('never lets a role grant user management or permanent deletion', async () => {
    const role = await createRole({ name: 'Tout', permissions: ['users:write', 'users:read', 'blog:delete', 'blog:read'] });
    expect('error' in role ? [] : role.permissions).toEqual(['blog:read']);
  });

  it('keeps the owner role locked', async () => {
    expect(await updateRole('owner', { permissions: [] })).toMatchObject({ error: expect.any(String) });
    expect((await getRole('owner'))?.isOwner).toBe(true);
  });

  it('gives one person tailor-made access without changing their former role', async () => {
    const result = await setUserPermissions('owner-1', 'nelly', ['ticketing:read', 'ticketing:write', 'speaker_applications:read']);
    expect(result).toMatchObject({ ok: true });
    const nelly = db.users.find((u) => u.id === 'nelly')!;
    const personal = await getRole(nelly.role);
    expect(personal?.personalForEmail).toBe('nelly@example.invalid');
    expect(personal?.permissions).toEqual(['ticketing:read', 'ticketing:write', 'speaker_applications:read']);
    // Dani still has the untouched editor role.
    expect(db.users.find((u) => u.id === 'dani')!.role).toBe('editor');
    expect((await getRole('editor'))?.permissions).toContain('blog:publish');
  });

  it('updates the same personal role on a second edit', async () => {
    await setUserPermissions('owner-1', 'nelly', ['ticketing:read']);
    const first = db.users.find((u) => u.id === 'nelly')!.role;
    await setUserPermissions('owner-1', 'nelly', ['events:read']);
    expect(db.users.find((u) => u.id === 'nelly')!.role).toBe(first);
    expect((await getRole(first))?.permissions).toEqual(['events:read']);
    expect(db.roles.filter((r) => r.personalForEmail)).toHaveLength(1);
  });

  it('refuses to give someone else a personal role', async () => {
    await setUserPermissions('owner-1', 'nelly', ['ticketing:read']);
    const nellyRole = db.users.find((u) => u.id === 'nelly')!.role;
    expect(await changeAdminUser('owner-1', 'dani', { role: nellyRole })).toMatchObject({ status: 400 });
  });

  it('removes a personal role once its person gets a shared role again', async () => {
    await setUserPermissions('owner-1', 'nelly', ['ticketing:read']);
    expect(db.roles.filter((r) => r.personalForEmail)).toHaveLength(1);
    expect(await changeAdminUser('owner-1', 'nelly', { role: 'editor' })).toMatchObject({ ok: true });
    expect(db.roles.filter((r) => r.personalForEmail)).toHaveLength(0);
  });

  it('refuses tailor-made access for an owner, or for yourself', async () => {
    expect(await setUserPermissions('nelly', 'owner-1', ['blog:read'])).toMatchObject({ status: 400 });
    expect(await setUserPermissions('nelly', 'nelly', ['blog:read'])).toMatchObject({ status: 400 });
  });

  it('deletes only unused custom roles', async () => {
    const role = await createRole({ name: 'Bénévoles', permissions: ['ticketing:read'] });
    if ('error' in role) throw new Error(role.error);
    expect(await deleteRole('editor')).toMatchObject({ status: 400 });
    db.users[1].role = role.key;
    expect(await deleteRole(role.key)).toMatchObject({ status: 409 });
    db.users[1].role = 'editor';
    expect(await deleteRole(role.key)).toEqual({ ok: true });
  });
});
