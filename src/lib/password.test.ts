import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';
import { hashPassword as hashPasswordFromScript } from '../../scripts/create-admin-user.mjs';

describe('password hashing', () => {
  it('accepts the right password and rejects a wrong one', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(await verifyPassword('correct horse battery', hash)).toBe(true);
    expect(await verifyPassword('correct horse batterY', hash)).toBe(false);
  });

  it('salts each hash', async () => {
    expect(await hashPassword('same password!')).not.toBe(await hashPassword('same password!'));
  });

  it('rejects missing or malformed hashes', async () => {
    expect(await verifyPassword('anything', null)).toBe(false);
    expect(await verifyPassword('anything', '')).toBe(false);
    expect(await verifyPassword('anything', 'plain-text-password')).toBe(false);
    expect(await verifyPassword('anything', 'scrypt$1$2$3$abc$def')).toBe(false);
  });

  it('verifies hashes made by scripts/create-admin-user.mjs', async () => {
    const hash: string = await hashPasswordFromScript('created by the CLI');
    expect(await verifyPassword('created by the CLI', hash)).toBe(true);
    expect(await verifyPassword('created by the cli', hash)).toBe(false);
  });
});
