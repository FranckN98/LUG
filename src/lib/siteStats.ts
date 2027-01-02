import type { Locale } from '@/i18n/config';
import { prisma } from '@/lib/prisma';

export type HomeStat = { value: number; suffix: string; label: string; complement?: string; icon?: string };
export type BlogStat = { value: string; label: string };

const DEFAULT_HOME_STATS: Record<Locale, HomeStat[]> = {
  fr: [
    { value: 2, suffix: '', label: 'Éditions', icon: 'calendar' },
    { value: 4, suffix: '', label: 'Documentaires', icon: 'clapperboard' },
    { value: 20, suffix: '', label: 'Partenaires', icon: 'storefront' },
    { value: 35, suffix: '', label: 'Intervenants', icon: 'mic' },
    { value: 35, suffix: '', label: 'Exposants', icon: 'storefront' },
    { value: 350, suffix: '', label: 'Participants', icon: 'users' },
    { value: 8000, suffix: '', label: 'Abonnés', icon: 'globe' },
  ],
  en: [
    { value: 2, suffix: '', label: 'Editions', icon: 'calendar' },
    { value: 4, suffix: '', label: 'Documentaries', icon: 'clapperboard' },
    { value: 20, suffix: '', label: 'Partners', icon: 'storefront' },
    { value: 35, suffix: '', label: 'Speakers', icon: 'mic' },
    { value: 35, suffix: '', label: 'Exhibitors', icon: 'storefront' },
    { value: 350, suffix: '', label: 'Participants', icon: 'users' },
    { value: 8000, suffix: '', label: 'Followers', icon: 'globe' },
  ],
  de: [
    { value: 2, suffix: '', label: 'Ausgaben', icon: 'calendar' },
    { value: 4, suffix: '', label: 'Dokumentationen', icon: 'clapperboard' },
    { value: 20, suffix: '', label: 'Partner', icon: 'storefront' },
    { value: 35, suffix: '', label: 'Speaker', icon: 'mic' },
    { value: 35, suffix: '', label: 'Aussteller', icon: 'storefront' },
    { value: 350, suffix: '', label: 'Teilnehmende', icon: 'users' },
    { value: 8000, suffix: '', label: 'Follower', icon: 'globe' },
  ],
};

type DefaultStat = {
  page: 'home' | 'blog';
  labelDe: string;
  labelEn: string;
  labelFr: string;
  complementDe?: string | null;
  complementEn?: string | null;
  complementFr?: string | null;
  icon?: string | null;
  valueNumber: number | null;
  suffix: string;
  valueText: string | null;
  displayOrder: number;
};

const DEFAULT_STATS: DefaultStat[] = [
  // Home: these rows seed the admin-managed public proof points when empty.
  {
    page: 'home', valueNumber: 2, suffix: '', valueText: null, displayOrder: 0,
    labelDe: 'Ausgaben', labelEn: 'Editions', labelFr: 'Éditions', icon: 'calendar',
  },
  {
    page: 'home', valueNumber: 4, suffix: '', valueText: null, displayOrder: 1,
    labelDe: 'Dokumentationen', labelEn: 'Documentaries', labelFr: 'Documentaires', icon: 'clapperboard',
  },
  {
    page: 'home', valueNumber: 20, suffix: '', valueText: null, displayOrder: 2,
    labelDe: 'Partner', labelEn: 'Partners', labelFr: 'Partenaires', icon: 'storefront',
  },
  {
    page: 'home', valueNumber: 35, suffix: '', valueText: null, displayOrder: 3,
    labelDe: 'Speaker', labelEn: 'Speakers', labelFr: 'Intervenants', icon: 'mic',
  },
  {
    page: 'home', valueNumber: 35, suffix: '', valueText: null, displayOrder: 4,
    labelDe: 'Aussteller', labelEn: 'Exhibitors', labelFr: 'Exposants', icon: 'storefront',
  },
  {
    page: 'home', valueNumber: 350, suffix: '', valueText: null, displayOrder: 5,
    labelDe: 'Teilnehmende', labelEn: 'Participants', labelFr: 'Participants', icon: 'users',
  },
  {
    page: 'home', valueNumber: 8000, suffix: '', valueText: null, displayOrder: 6,
    labelDe: 'Follower', labelEn: 'Followers', labelFr: 'Abonnés', icon: 'globe',
  },
  // Blog
  {
    page: 'blog',
    valueNumber: 300,
    suffix: '+',
    valueText: '300+',
    displayOrder: 0,
    labelDe: 'Teilnehmer:innen 2025',
    labelEn: 'Attendees in 2025',
    labelFr: 'Participants en 2025',
  },
  {
    page: 'blog',
    valueNumber: 10,
    suffix: '+',
    valueText: '10+',
    displayOrder: 1,
    labelDe: 'Partner & Sponsoren',
    labelEn: 'Partners & Sponsors',
    labelFr: 'Partenaires & Sponsors',
  },
  {
    page: 'blog',
    valueNumber: 1,
    suffix: '',
    valueText: '1',
    displayOrder: 2,
    labelDe: 'Mega Konferenz',
    labelEn: 'Mega Conference',
    labelFr: 'Méga Conférence',
  },
];

/**
 * Seeds default KPI rows for a given page if none exist. Idempotent.
 */
export async function ensureDefaultStats(page?: 'home' | 'blog'): Promise<void> {
  try {
    const pages: Array<'home' | 'blog'> = page ? [page] : ['home', 'blog'];
    for (const p of pages) {
      const count = await prisma.siteStat.count({ where: { page: p } });
      if (count === 0) {
        const defaults = DEFAULT_STATS.filter((s) => s.page === p);
        if (defaults.length > 0) {
          await prisma.siteStat.createMany({
            data: defaults.map((s) => ({
              page: s.page,
              labelDe: s.labelDe,
              labelEn: s.labelEn,
              labelFr: s.labelFr,
              complementDe: s.complementDe,
              complementEn: s.complementEn,
              complementFr: s.complementFr,
              icon: s.icon,
              valueNumber: s.valueNumber,
              suffix: s.suffix,
              valueText: s.valueText,
              displayOrder: s.displayOrder,
              isActive: true,
            })),
          });
        }
      }
    }
  } catch {
    // ignore seed errors (DB might be unavailable during build)
  }
}

export async function getHomeStats(loc: Locale): Promise<HomeStat[] | null> {
  try {
    await ensureDefaultStats('home');
    const rows = await prisma.siteStat.findMany({
      where: { page: 'home', isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
    const valuedRows = rows.filter((row) => row.valueNumber !== null);
    if (valuedRows.length === 0) return DEFAULT_HOME_STATS[loc];
    return valuedRows.map((r) => {
      return {
        value: r.valueNumber!,
        suffix: r.suffix ?? '',
        label: loc === 'fr' ? r.labelFr : loc === 'de' ? r.labelDe : r.labelEn,
        complement: loc === 'fr' ? r.complementFr ?? '' : loc === 'de' ? r.complementDe ?? '' : r.complementEn ?? '',
        icon: r.icon ?? '',
      };
    });
  } catch {
    return DEFAULT_HOME_STATS[loc];
  }
}

/**
 * Stats shown on the Blog & Impact page. They are the homepage KPIs, so the
 * figures are edited in one place (dashboard → KPIs & Statistiques) and the
 * two pages can't contradict each other. The old "blog" rows stay in the
 * database, unused.
 */
export async function getBlogStats(loc: Locale): Promise<BlogStat[] | null> {
  const stats = await getHomeStats(loc);
  if (!stats) return null;
  return stats.map((s) => ({ value: `${s.value}${s.suffix}`, label: s.label }));
}
