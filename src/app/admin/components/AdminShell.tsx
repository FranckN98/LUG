'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AdminNotificationBell } from './AdminNotificationBell';
import { AdminToaster, adminNotify } from './AdminToaster';
import { ADMIN_SECTIONS } from '@/lib/adminSections';
import { ADMIN_THEME_COOKIE, type AdminTheme } from '@/lib/adminTheme';

const allNavItems = [
  {
    href: '/admin',
    label: 'Dashboard',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    href: '/admin/homepage',
    label: "Page d'accueil",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
      </svg>
    ),
  },
  {
    href: '/admin/media',
    label: 'Médiathèque',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    href: '/admin/blog',
    label: 'Blog & Impact',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
  {
    href: '/admin/editorial',
    label: 'Assistant éditorial',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3zm7 13l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" />
      </svg>
    ),
  },
  {
    href: '/admin/newsletter',
    label: 'Newsletter',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    href: '/admin/events',
    label: 'Événements',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    href: '/admin/speaker-applications',
    label: 'Candidatures Speakers',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0M19 8v6m3-3h-6" />
      </svg>
    ),
  },
  {
    href: '/admin/communication',
    label: 'Communication',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 16h-1v-4h-1m1-4h.01M21 12A9 9 0 113 12a9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    href: '/admin/feedback',
    label: 'Feedback',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 8h10M7 12h6m-7 8-3 2 1-4a7 7 0 1113.5-2.5A7 7 0 017 20Z" />
      </svg>
    ),
  },
  {
    href: '/admin/team',
    label: 'Équipe',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    href: '/admin/members',
    label: 'Membres',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
  {
    href: '/admin/analytics',
    label: 'Analytics',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 3v18h18M7 14l3-3 4 4 5-7" />
      </svg>
    ),
  },
  {
    href: '/admin/email-templates',
    label: 'Email Templates',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 13l-3 3-3-3" />
      </svg>
    ),
  },
  {
    href: '/admin/sponsor-documents',
    label: 'PDFs Sponsors',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h7l5 5v11a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    href: '/admin/booth-reservations',
    label: 'Stands',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6M9 12h.01M15 12h.01" />
      </svg>
    ),
  },
  {
    href: '/admin/partners',
    label: 'Partenaires & Sponsors',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
      </svg>
    ),
  },
  {
    href: '/admin/social-links',
    label: 'Linktree',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 8h8M8 12h8M8 16h8M5 8h.01M5 12h.01M5 16h.01" />
      </svg>
    ),
  },
  {
    href: '/admin/ticketing',
    label: 'Billetterie 2026',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 9.5a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 9.5v1a2 2 0 0 0 0 4v1a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5v-1a2 2 0 0 0 0-4v-1Z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 8v8" strokeDasharray="2 2" />
      </svg>
    ),
  },
  {
    href: '/admin/countdown',
    label: 'Countdown',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 2m6-2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    href: '/admin/users',
    label: 'Utilisateurs & rôles',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 11c1.657 0 3-1.343 3-3S13.657 5 12 5 9 6.343 9 8s1.343 3 3 3zm0 2c-2.761 0-5 1.567-5 3.5V18h10v-1.5c0-1.933-2.239-3.5-5-3.5zm6-6v4m2-2h-4" />
      </svg>
    ),
  },
];

export type AdminShellUser = { name: string; email: string; role: string; roleName: string };


/** White "U" mark, from the media library (Vercel Blob). */
const ADMIN_LOGO_URL =
  'https://ilehbjm6jtrg2e7b.public.blob.vercel-storage.com/media/2b83567d-41d5-4711-9c83-3feadada1fc7-levelup-logo-blanc-512-nUe8RbDWFLDCehAwOTOaTTU3Ss8Npr.png';

export default function AdminShell({
  children,
  user,
  permissions,
  initialTheme = 'light',
}: {
  children: React.ReactNode;
  user: AdminShellUser | null;
  permissions: string[];
  initialTheme?: AdminTheme;
}) {
  const pathname = usePathname();

  // Only the sections this role may open are shown in the menu.
  const navItems = allNavItems.filter((item) => {
    const section = ADMIN_SECTIONS.find((s) => s.href === item.href);
    return !section || permissions.includes(section.permission);
  });

  // An admin API call refused for this role (403) shows a clear message
  // instead of failing silently.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      const url = typeof args[0] === 'string' ? args[0] : args[0] instanceof URL ? args[0].href : args[0].url;
      // Only for something the person did (save, send, delete...). A page that
      // loads data the role can't read (GET) shows what it can, without an alert.
      const method = (args[1]?.method ?? (args[0] instanceof Request ? args[0].method : 'GET')).toUpperCase();
      if (response.status === 403 && url.includes('/api/admin/') && method !== 'GET' && method !== 'HEAD') {
        adminNotify.error("Votre rôle ne permet pas cette action. Demandez à un owner si vous en avez besoin.");
      }
      return response;
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, []);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState<AdminTheme>(initialTheme);

  function toggleTheme() {
    const next: AdminTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.cookie = `${ADMIN_THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (drawerOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [drawerOpen]);

  // Public pages (login, invitation link) are shown without the admin menu.
  if (pathname === '/admin/login' || pathname.startsWith('/admin/invitation/')) return <>{children}</>;

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.assign('/admin/login');
  }

  // Find current page label for mobile header
  const currentItem = navItems.find((item) =>
    item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href),
  );

  const initials = (user?.name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  // Menu groups, separated by a thin line (no headings). Account management
  // sits apart at the end, like app settings.
  const NAV_GROUPS: { id: string; hrefs: string[] }[] = [
    { id: 'overview', hrefs: ['/admin', '/admin/analytics'] },
    { id: 'site', hrefs: ['/admin/homepage', '/admin/countdown', '/admin/blog', '/admin/team', '/admin/social-links', '/admin/media'] },
    { id: 'communication', hrefs: ['/admin/newsletter', '/admin/communication', '/admin/email-templates'] },
    { id: 'events', hrefs: ['/admin/events', '/admin/speaker-applications', '/admin/ticketing', '/admin/booth-reservations', '/admin/feedback'] },
    { id: 'community', hrefs: ['/admin/members', '/admin/partners', '/admin/sponsor-documents'] },
    { id: 'administration', hrefs: ['/admin/users'] },
  ];
  const normalize = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const search = normalize(query.trim());
  const visible = navItems.filter((item) => !search || normalize(item.label).includes(search));
  const groupedNav = NAV_GROUPS.map((group) => ({
    id: group.id,
    items: group.hrefs.map((href) => visible.find((item) => item.href === href)).filter((item): item is (typeof navItems)[number] => !!item),
  }))
    .concat([{ id: 'other', items: visible.filter((item) => !NAV_GROUPS.some((g) => g.hrefs.includes(item.href))) }])
    .filter((group) => group.items.length > 0);

  const dark = theme === 'dark';
  // The light design converts the pages' classes inside .admin-surface; in dark
  // mode .admin-surface-dark keeps them dark, in neutral tones (see globals.css).
  const surface = dark ? 'admin-surface-dark' : 'admin-surface';
  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={dark ? 'Mode clair' : 'Mode sombre'}
      className="admin-icon-btn inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/80 transition hover:bg-white/10"
    >
      {dark ? (
        <svg className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4" />
          <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
        </svg>
      ) : (
        <svg className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
        </svg>
      )}
    </button>
  );

  // Shared by the desktop sidebar and the mobile drawer.
  const navigation = (onNavigate?: () => void) => (
    <>
      {/* Brand */}
      <Link href="/admin" onClick={onNavigate} className="flex items-center gap-3 px-4 pb-3 pt-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ADMIN_LOGO_URL} alt="Level Up in Germany" width={32} height={32} className="h-8 w-8 shrink-0 rounded-md" />
        <span aria-hidden="true" className="h-6 w-px bg-[#3a3a3a]" />
        <span className="text-[13px] font-semibold uppercase tracking-[0.18em] text-white">Admin</span>
      </Link>

      {/* Search */}
      <div className="px-2.5 pb-2">
        <label className="relative block">
          <span className="sr-only">Rechercher une section</span>
          <svg className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8f8f8f]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher"
            className="w-full rounded-lg border border-[#2a2a2a] bg-[#161616] py-[7px] pl-8 pr-2.5 text-[13px] text-white placeholder-[#8f8f8f] focus:border-[#4a4a4a] focus:outline-none"
          />
        </label>
      </div>

      {/* Sections, grouped by theme and separated by thin lines */}
      <nav className="flex-1 overflow-y-auto px-2.5 pb-3">
        {groupedNav.length === 0 && <p className="px-2.5 py-2 text-[13px] text-[#8f8f8f]">Aucune section trouvée.</p>}
        {groupedNav.map((group, index) => (
          <div key={group.id} className={index > 0 ? 'mt-1.5 border-t border-[#262626] pt-1.5' : ''}>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      setQuery('');
                      onNavigate?.();
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-[5px] text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f] ${
                      active ? 'bg-[#2a2a2a] text-white' : 'text-[#c9c9c9] hover:bg-[#1f1f1f] hover:text-white'
                    }`}
                  >
                    <span className={active ? 'text-[#ff4d5e]' : 'text-[#8f8f8f]'}>{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Signed-in user */}
      <div className="border-t border-[#262626] px-2.5 py-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ffd23f] text-[12px] font-bold text-[#1a1a1a]">
            {initials}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-medium text-white">{user?.name ?? ''}</p>
            <p className="truncate text-[11px] text-[#8f8f8f]">{user?.roleName ?? ''}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Déconnexion"
            aria-label="Déconnexion"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8f8f8f] transition-colors hover:bg-[#1f1f1f] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="admin-shell min-h-screen bg-[#0b0b0b] md:flex md:h-screen md:overflow-hidden">

      {/* ── Mobile top bar ────────────────────────────────────────────────── */}
      <div className={`${surface} sticky top-0 z-40 border-b backdrop-blur md:hidden ${dark ? 'border-[#262626] bg-[rgb(17,17,17)]/95' : 'border-[#ebebeb] bg-white/95'}`}>
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <button
            onClick={() => setDrawerOpen(true)}
            className="admin-icon-btn inline-flex h-9 w-9 items-center justify-center rounded-lg"
            aria-label="Ouvrir le menu"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <p className={`min-w-0 flex-1 truncate text-center text-[15px] font-semibold ${dark ? 'text-[#ededed]' : 'text-[#1a1a1a]'}`}>
            {currentItem?.label ?? 'Level Up in Germany'}
          </p>
          {themeButton}
          <AdminNotificationBell />
        </div>
      </div>

      {/* ── Mobile drawer ─────────────────────────────────────────────────── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-black/50 animate-[fadeIn_0.2s_ease-out]"
          />
          <aside className="absolute bottom-0 left-0 top-0 flex w-[82%] max-w-xs flex-col bg-[#0b0b0b] shadow-2xl animate-[slideInLeft_0.25s_cubic-bezier(0.22,1,0.36,1)]">
            {navigation(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      {/* ── Sidebar (desktop) ─────────────────────────────────────────────── */}
      <aside className="hidden w-60 shrink-0 flex-col md:flex">{navigation()}</aside>

      {/* ── Content: white canvas with rounded corners ────────────────────── */}
      <main className={`${surface} min-w-0 flex-1 overflow-auto md:my-2 md:mr-2 md:rounded-2xl ${dark ? 'bg-[rgb(17,17,17)] md:border md:border-[#222]' : 'bg-white'}`}>
        <div className={`sticky top-0 z-30 hidden items-center justify-between gap-3 border-b px-6 py-3 backdrop-blur md:flex ${dark ? 'border-[#262626] bg-[rgb(17,17,17)]/90' : 'border-[#ebebeb] bg-white/90'}`}>
          <p className={`truncate text-[15px] font-semibold ${dark ? 'text-[#ededed]' : 'text-[#1a1a1a]'}`}>{currentItem?.label ?? 'Administration'}</p>
          <div className="flex items-center gap-2">
            {themeButton}
            <AdminNotificationBell />
          </div>
        </div>
        <div className="admin-page">{children}</div>
      </main>

      {/* Global toast notifications for save / delete operations. */}
      <AdminToaster />

    </div>
  );
}
