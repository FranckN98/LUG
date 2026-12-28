import type { Permission } from '@/lib/permissions';

/**
 * Admin sections: their URL and the permission needed to open them.
 * Used by the sidebar (to hide what a role can't open) and by the page
 * guards (to refuse it on the server). The API routes check their own,
 * finer permissions (write, publish, delete...).
 */
export type AdminSection = { href: string; label: string; permission: Permission };

export const ADMIN_SECTIONS: readonly AdminSection[] = [
  { href: '/admin', label: 'Dashboard', permission: 'dashboard:read' },
  { href: '/admin/homepage', label: "Page d'accueil", permission: 'homepage:read' },
  { href: '/admin/media', label: 'Médiathèque', permission: 'media:read' },
  { href: '/admin/blog', label: 'Blog & Impact', permission: 'blog:read' },
  { href: '/admin/editorial', label: 'Assistant éditorial', permission: 'blog:write' },
  { href: '/admin/newsletter', label: 'Newsletter', permission: 'newsletter_subscribers:read' },
  { href: '/admin/events', label: 'Événements', permission: 'events:read' },
  { href: '/admin/speaker-applications', label: 'Candidatures Speakers', permission: 'speaker_applications:read' },
  { href: '/admin/events_backup', label: 'Événements (ancienne version)', permission: 'events:read' },
  { href: '/admin/communication', label: 'Communication', permission: 'communication:read' },
  { href: '/admin/feedback', label: 'Feedback', permission: 'feedback:read' },
  { href: '/admin/team', label: 'Équipe', permission: 'team:read' },
  { href: '/admin/members', label: 'Membres', permission: 'members:read' },
  { href: '/admin/analytics', label: 'Analytics', permission: 'analytics:read' },
  { href: '/admin/email-templates', label: 'Email Templates', permission: 'email_templates:read' },
  { href: '/admin/sponsor-documents', label: 'PDFs Sponsors', permission: 'sponsor_documents:read' },
  { href: '/admin/booth-reservations', label: 'Stands', permission: 'booths:read' },
  { href: '/admin/partners', label: 'Partenaires & Sponsors', permission: 'partners:read' },
  { href: '/admin/social-links', label: 'Linktree', permission: 'linktree:read' },
  { href: '/admin/ticketing', label: 'Billetterie 2026', permission: 'ticketing:read' },
  { href: '/admin/countdown', label: 'Countdown', permission: 'homepage:read' },
  { href: '/admin/users', label: 'Utilisateurs & rôles', permission: 'users:read' },
];

/** The section a path belongs to (longest matching prefix), or undefined. */
export function sectionForPath(pathname: string): AdminSection | undefined {
  let best: AdminSection | undefined;
  for (const section of ADMIN_SECTIONS) {
    const matches = section.href === '/admin' ? pathname === '/admin' : pathname === section.href || pathname.startsWith(`${section.href}/`);
    if (matches && (!best || section.href.length > best.href.length)) best = section;
  }
  return best;
}

export function sectionByHref(href: string): AdminSection {
  const section = ADMIN_SECTIONS.find((s) => s.href === href);
  if (!section) throw new Error(`Unknown admin section ${href}`);
  return section;
}
