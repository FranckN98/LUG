import { beforeEach, describe, expect, it, vi } from 'vitest';

const siteConfigDb = vi.hoisted(() => ({
  findUnique: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: { siteConfig: siteConfigDb },
}));

vi.mock('@/lib/adminAuth', () => ({
  requirePermission: vi.fn(async () => null),
}));

import { GET, PATCH } from './route';

describe('admin site config Christmas theme setting', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the saved disabled state from GET', async () => {
    siteConfigDb.findUnique.mockResolvedValue({ id: 'singleton', christmasThemeEnabled: false });

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ christmasThemeEnabled: false });
  });

  it('persists false rather than treating it as an omitted value', async () => {
    siteConfigDb.upsert.mockResolvedValue({ id: 'singleton', christmasThemeEnabled: false });

    const response = await PATCH(new Request('http://localhost/api/admin/site-config', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ christmasThemeEnabled: false }),
    }));

    expect(response.status).toBe(200);
    expect(siteConfigDb.upsert).toHaveBeenCalledWith(expect.objectContaining({
      update: expect.objectContaining({ christmasThemeEnabled: false }),
      create: expect.objectContaining({ christmasThemeEnabled: false }),
    }));
    await expect(response.json()).resolves.toMatchObject({ christmasThemeEnabled: false });
  });

  it('keeps the existing seasonal experience enabled when an older client omits the setting', async () => {
    siteConfigDb.upsert.mockResolvedValue({ id: 'singleton', christmasThemeEnabled: true });

    await PATCH(new Request('http://localhost/api/admin/site-config', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }));

    expect(siteConfigDb.upsert).toHaveBeenCalledWith(expect.objectContaining({
      update: expect.objectContaining({ christmasThemeEnabled: true }),
      create: expect.objectContaining({ christmasThemeEnabled: true }),
    }));
  });

  it('rejects invalid values without writing to the database', async () => {
    const response = await PATCH(new Request('http://localhost/api/admin/site-config', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ christmasThemeEnabled: 'false' }),
    }));

    expect(response.status).toBe(400);
    expect(siteConfigDb.upsert).not.toHaveBeenCalled();
  });
});
