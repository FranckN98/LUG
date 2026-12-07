import type { Locale } from '@/i18n/config';
import { prisma } from '@/lib/prisma';

export type HomeStat = { value: number; suffix: string; label: string; complement?: string; icon?: string };
export type BlogStat = { value: string; label: string };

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
  // Home: approved proof points shown directly below the hero.
  {
    page: 'home',
    valueNumber: 45,
    suffix: '',
    valueText: null,
    displayOrder: 0,
    labelDe: 'Eingeladene Speaker',
    labelEn: 'Guest speakers',
    labelFr: 'Intervenants invités',
    icon: 'mic',
  },
  {
    page: 'home',
    valueNumber: 380,
    suffix: '',
    valueText: null,
    displayOrder: 1,
    labelDe: 'Versammelte Teilnehmende',
    labelEn: 'Participants gathered',
    labelFr: 'Participants réunis',
    icon: 'users',
  },
  {
    page: 'home',
    valueNumber: 30,
    suffix: '',
    valueText: null,
    displayOrder: 2,
    labelDe: 'Aussteller',
    labelEn: 'Exhibitors',
    labelFr: 'Exposants',
    icon: 'storefront',
  },
  {
    page: 'home',
    valueNumber: 4,
    suffix: '',
    valueText: null,
    displayOrder: 3,
    labelDe: 'Produzierte Dokumentationen', labelEn: 'Documentaries produced', labelFr: 'Documentaires réalisés',
    icon: 'clapperboard',
  },
  {
    page: 'home',
    valueNumber: 2,
    suffix: '',
    valueText: null,
    displayOrder: 4,
    labelDe: 'Ausgaben', labelEn: 'Editions', labelFr: 'Éditions',
    complementDe: '3 Wochen vorher ausverkauft', complementEn: 'Sold out 3 weeks in advance', complementFr: 'Complet 3 semaines avant',
    icon: 'calendar',
  },
  {
    page: 'home',
    valueNumber: 7500,
    suffix: '',
    valueText: null,
    displayOrder: 5,
    labelDe: 'Follower insgesamt', labelEn: 'Total followers', labelFr: 'Abonnés cumulés',
    icon: 'globe',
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

function pickLabel(loc: Locale, row: { labelDe: string; labelEn: string; labelFr: string }): string {
  if (loc === 'fr') return row.labelFr || row.labelEn;
  if (loc === 'de') return row.labelDe || row.labelEn;
  return row.labelEn;
}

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
    if (rows.length === 0) return null;
    return rows.map((r) => {
      const isLegacyPartnerKpi = [r.labelDe, r.labelEn, r.labelFr].some((label) =>
        ['Mobilisierte Partner', 'Partners mobilised', 'Partners mobilized', 'Partenaires mobilisés'].includes(label.trim()),
      );
      if (isLegacyPartnerKpi) {
        return {
          value: 30,
          suffix: '',
          label: loc === 'fr' ? 'Exposants' : loc === 'de' ? 'Aussteller' : 'Exhibitors',
          complement: '',
          icon: 'storefront',
        };
      }
      const isParticipantKpi = [r.labelDe, r.labelEn, r.labelFr].some((label) =>
        ['Versammelte Teilnehmende', 'Participants gathered', 'Participants réunis'].includes(label.trim()),
      );
      if (isParticipantKpi) {
        return {
          value: 380,
          suffix: r.suffix ?? '',
          label: loc === 'fr' ? 'Participants réunis' : loc === 'de' ? 'Versammelte Teilnehmende' : 'Participants gathered',
          complement: loc === 'fr' ? r.complementFr ?? '' : loc === 'de' ? r.complementDe ?? '' : r.complementEn ?? '',
          icon: r.icon ?? 'users',
        };
      }
      return {
        value: r.valueNumber ?? 0,
        suffix: r.suffix ?? '',
        label: loc === 'fr' ? r.labelFr : loc === 'de' ? r.labelDe : r.labelEn,
        complement: loc === 'fr' ? r.complementFr ?? '' : loc === 'de' ? r.complementDe ?? '' : r.complementEn ?? '',
        icon: r.icon ?? '',
      };
    });
  } catch {
    return null;
  }
}

export async function getBlogStats(loc: Locale): Promise<BlogStat[] | null> {
  try {
    await ensureDefaultStats('blog');
    const rows = await prisma.siteStat.findMany({
      where: { page: 'blog', isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
    if (rows.length === 0) return null;
    return rows.map((r) => ({
      value:
        r.valueText && r.valueText.trim()
          ? r.valueText.trim()
          : `${r.valueNumber ?? 0}${r.suffix ?? ''}`,
      label: pickLabel(loc, r),
    }));
  } catch {
    return null;
  }
}
