import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NextRequest } from 'next/server';

/**
 * Every admin API handler must check a permission before doing any work.
 * For each handler and each role that lacks its permission, this calls the
 * real handler and expects 403. The database mock only knows the signed-in
 * account: a handler that touched any other data before its check would crash
 * instead of answering 403.
 */

const signedIn = vi.hoisted(() => {
  process.env.ADMIN_SESSION_SECRET = 'route-guard-test-secret-0123456789';
  process.env.RESEND_API_KEY ??= 're_test_not_a_real_key';
  return { role: 'editor' as string, cookie: '' };
});

vi.mock('next/headers', () => ({
  cookies: () => ({ get: () => ({ value: signedIn.cookie }) }),
  headers: () => new Headers(),
}));

vi.mock('server-only', () => ({}));

vi.mock('@/lib/prisma', () => {
  const findUnique = async () => ({
    id: 'user-1',
    email: 'test@example.invalid',
    name: 'Test',
    role: signedIn.role,
    status: 'active',
    sessionVersion: 1,
  });
  const fail = () => {
    throw new Error('Handler touched the database before checking permissions');
  };
  const model = new Proxy({}, { get: () => fail });
  return {
    prisma: new Proxy(
      {
        adminUser: { findUnique },
        adminAuditLog: { create: async () => ({}) },
      },
      { get: (target, key) => (key in target ? target[key as keyof typeof target] : model) },
    ),
  };
});

import { ADMIN_ROLES, type AdminRole } from '@/lib/adminRoles';
import { canAny, type Permission } from '@/lib/permissions';
import { createAdminSession } from '@/lib/adminAuth';

signedIn.cookie = createAdminSession({ id: 'user-1', sessionVersion: 1 });

const ROOT = path.join(__dirname);
const PUBLIC_ROUTES = new Set(['login', 'logout', 'two-factor/verify', 'two-factor/resend', 'oauth/google/start', 'oauth/google/callback']);
/** Handlers that do nothing (they only answer 405), so they need no check. */
const NO_OP_HANDLERS = new Set(['buttons POST']);

type Handler = { route: string; method: string; file: string; permissions: Permission[] };

function findHandlers(): Handler[] {
  const handlers: Handler[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'route.ts') {
        const route = path.relative(ROOT, dir).split(path.sep).join('/');
        if (PUBLIC_ROUTES.has(route)) continue;
        const source = fs.readFileSync(full, 'utf8');
        const starts = Array.from(source.matchAll(/export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\b/g));
        starts.forEach((match, i) => {
          const body = source.slice(match.index, starts[i + 1]?.index ?? source.length);
          const guard = body.match(/(?:requirePermission|authorize)\((\[[^\]]*\]|'[^']*')\)/);
          const permissions = guard ? Array.from(guard[1].matchAll(/'([^']+)'/g)).map((m) => m[1] as Permission) : [];
          handlers.push({ route, method: match[1], file: full, permissions });
        });
      }
    }
  };
  walk(ROOT);
  return handlers;
}

const handlers = findHandlers();

describe('admin API permission guards', () => {
  it('finds the admin routes', () => {
    expect(handlers.length).toBeGreaterThan(100);
  });

  it('checks a permission in every handler', () => {
    const unguarded = handlers
      .filter((h) => h.permissions.length === 0 && !NO_OP_HANDLERS.has(`${h.route} ${h.method}`))
      .map((h) => `${h.route} ${h.method}`);
    expect(unguarded).toEqual([]);
  });

  it('no longer uses the role-less requireAdmin() guard', () => {
    const stale = handlers.filter((h) => /requireAdmin\(/.test(fs.readFileSync(h.file, 'utf8'))).map((h) => h.route);
    expect(Array.from(new Set(stale))).toEqual([]);
  });

  const forbiddenCases = handlers.flatMap((h) =>
    ADMIN_ROLES.filter((role) => h.permissions.length > 0 && !canAny({ role }, h.permissions)).map((role) => ({ ...h, role })),
  );

  describe.each(forbiddenCases)('$route $method as $role', ({ file, method, role }) => {
    let response: Response;
    beforeAll(async () => {
      signedIn.role = role as AdminRole;
      const mod = (await import(/* @vite-ignore */ file)) as Record<string, (req: NextRequest, ctx: unknown) => Promise<Response>>;
      const { NextRequest } = await import('next/server');
      const req = new NextRequest('http://localhost/api/admin/test', {
        method,
        body: method === 'GET' ? undefined : '{}',
        headers: { 'content-type': 'application/json' },
      });
      response = await mod[method](req, { params: { id: 'x', entryId: 'x', tagId: 'x', winnerId: 'x' } });
    });

    it('answers 403', () => {
      expect(response.status).toBe(403);
    });
  });
});
