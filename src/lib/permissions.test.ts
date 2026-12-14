import { describe, expect, it } from 'vitest';
import { ADMIN_ROLES, type AdminRole } from './adminRoles';
import { ACTIONS, RESOURCES, ROLE_PERMISSIONS, can, type Resource } from './permissions';

/**
 * Section 4 of RBAC_admin_levelup.md, cell by cell, in the column order
 * owner | admin | events | partnerships | editor | media.
 * C = everything, P = read/write/publish, B = read/write, L = read, - = nothing.
 */
const SPEC: Record<Resource, string> = {
  dashboard: 'C P L L L L',
  homepage: 'C P - - P -',
  team: 'C P - - B -',
  media: 'C P P P P P',
  blog: 'C P - - P -',
  newsletter_subscribers: 'C P L - L -',
  newsletter_campaigns: 'C P - - B -',
  events: 'C P P L L -',
  events_gallery: 'C P P - - B',
  communication: 'C P P - B -',
  feedback: 'C L L - L -',
  members: 'C P P - - -',
  analytics: 'C L L L L -',
  email_templates: 'C P - P - -',
  sponsor_documents: 'C P - P - -',
  booths: 'C P P P - -',
  partners: 'C P L P - -',
  linktree: 'C P - - P -',
  ticketing: 'C P P - - -',
  lemfi_contest: 'C P - - - -',
  users: 'C - - - - -',
  audit_log: 'C L - - - -',
};

const COLUMNS: AdminRole[] = ['owner', 'admin', 'events', 'partnerships', 'editor', 'media'];

describe('permission matrix', () => {
  for (const resource of RESOURCES) {
    const levels = SPEC[resource].split(' ');
    COLUMNS.forEach((role, i) => {
      const level = levels[i];
      it(`${role} on ${resource} is ${level}`, () => {
        const user = { role };
        expect(can(user, `${resource}:read`)).toBe(level !== '-');
        expect(can(user, `${resource}:write`)).toBe(['C', 'P', 'B'].includes(level));
        expect(can(user, `${resource}:publish`)).toBe(['C', 'P'].includes(level));
        expect(can(user, `${resource}:delete`)).toBe(level === 'C');
      });
    });
  }

  it('only owners can permanently delete', () => {
    for (const role of ADMIN_ROLES) {
      const deletes = Array.from(ROLE_PERMISSIONS[role]).filter((p) => p.endsWith(':delete'));
      expect(deletes.length > 0).toBe(role === 'owner');
    }
  });

  it('owners have every permission', () => {
    expect(ROLE_PERMISSIONS.owner.size).toBe(RESOURCES.length * ACTIONS.length);
  });

  it('editors prepare newsletter campaigns but only admins and owners send them', () => {
    expect(can({ role: 'editor' }, 'newsletter_campaigns:write')).toBe(true);
    for (const role of ADMIN_ROLES) {
      expect(can({ role }, 'newsletter_campaigns:send')).toBe(role === 'owner' || role === 'admin');
    }
  });

  it('partnerships can send prospecting emails from templates', () => {
    expect(can({ role: 'partnerships' }, 'email_templates:send')).toBe(true);
    expect(can({ role: 'editor' }, 'email_templates:send')).toBe(false);
  });

  it('limits CSV exports to the role’s own sections', () => {
    const exportsOf = (role: AdminRole) =>
      Array.from(ROLE_PERMISSIONS[role]).filter((p) => p.endsWith(':export')).map((p) => p.split(':')[0]).sort();
    expect(exportsOf('events')).toEqual(['booths', 'events', 'feedback', 'members', 'ticketing']);
    expect(exportsOf('partnerships')).toEqual(['booths', 'partners', 'sponsor_documents']);
    expect(exportsOf('editor')).toEqual([]);
    expect(exportsOf('media')).toEqual([]);
    expect(exportsOf('admin')).not.toContain('users');
  });

  it('keeps personal data away from the media role', () => {
    for (const resource of ['newsletter_subscribers', 'members', 'booths', 'feedback', 'lemfi_contest'] as const) {
      expect(can({ role: 'media' }, `${resource}:read`)).toBe(false);
    }
  });

  it('refuses everything without a user', () => {
    expect(can(null, 'dashboard:read')).toBe(false);
  });
});
