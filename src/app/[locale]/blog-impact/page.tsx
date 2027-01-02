import type { Locale } from '@/i18n/config';
import { BlogImpactExplorer, type BlogListingItem } from '@/components/BlogImpactExplorer';
import { generateMetadataForPath } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { getHomeStats } from '@/lib/siteStats';
import { AnimatedStat } from '@/components/AnimatedStat';
import { formatReadingTime } from '@/lib/readingTime';
import { pickBlogTranslation } from '@/lib/blogTranslation';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import { removeEnDash } from '@/lib/removeEnDash';

// Always render fresh from the DB so admin edits / new translations appear
// immediately without redeploy.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return generateMetadataForPath(props.params, '/blog-impact');
}

const content: Record<Locale, {
  eyebrow: string; title: string; intro: string;
  comingSoon: string; comingSoonBody: string;
  statsLabel: string;
  all: string; featured: string;
  readMore: string; noResults: string; clear: string; archive: string; openImage: string;
}> = {
  de: {
    eyebrow: 'Stories & Wirkung',
    title: 'Blog & Impact',
    intro: 'Erfahrungen, Ressourcen und der messbare Einfluss unserer Community auf die Diaspora in Deutschland.',
    comingSoon: 'Bald verfügbar',
    comingSoonBody: 'Unsere ersten Artikel und Impact-Berichte sind in Vorbereitung. Folgen Sie uns, um als Erste informiert zu werden.',
    statsLabel: 'Unsere Wirkung bisher',
    all: 'Alle Themen',
    featured: 'Im Fokus', readMore: 'Weiterlesen', noResults: 'Keine passenden Artikel gefunden.', clear: 'Filter zurücksetzen', archive: 'Community-Feed', openImage: 'Bild in voller Größe öffnen',
  },
  en: {
    eyebrow: 'Stories & Impact',
    title: 'Blog & Impact',
    intro: 'Experiences, resources and the measurable influence of our community on the diaspora in Germany.',
    comingSoon: 'Coming soon',
    comingSoonBody: 'Our first articles and impact reports are being prepared. Follow us to be the first to know.',
    statsLabel: 'Our impact so far',
    all: 'All topics',
    featured: 'Featured', readMore: 'Read the story', noResults: 'No matching articles found.', clear: 'Clear filters', archive: 'Community feed', openImage: 'View full-size image',
  },
  fr: {
    eyebrow: 'Récits & Impact',
    title: 'Blog & Impact',
    intro: 'Témoignages, ressources et l\'influence mesurable de notre communauté sur la diaspora en Allemagne.',
    comingSoon: 'Bientôt disponible',
    comingSoonBody: 'Nos premiers articles et rapports d\'impact sont en préparation. Suivez-nous pour être les premiers informés.',
    statsLabel: 'Notre impact jusqu\'ici',
    all: 'Tous les thèmes',
    featured: 'À la une', readMore: 'Lire l’article', noResults: 'Aucun article ne correspond à la recherche.', clear: 'Effacer les filtres', archive: 'Le fil de la communauté', openImage: 'Ouvrir l’image en grand',
  },
};

export default async function BlogImpactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = (locale === 'de' || locale === 'en' || locale === 'fr' ? locale : 'en') as Locale;
  const t = content[loc];

  let posts: Array<Awaited<ReturnType<typeof prisma.blogPost.findMany>>[number] & { translations: Awaited<ReturnType<typeof prisma.blogPostTranslation.findMany>> }> = [];
  try {
    const now = new Date();
    posts = await prisma.blogPost.findMany({
      where: {
        published: true,
        OR: [
          { publishedAt: null },
          { publishedAt: { lte: now } },
        ],
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      include: { translations: true },
    });
  } catch {
    // blogPost model not yet available — show coming soon
  }

  const dbStats = await getHomeStats(loc);
  const listingPosts: BlogListingItem[] = posts.map((post) => {
    const translation = pickBlogTranslation(post, loc);
    const authoredExcerpt = translation.excerpt?.trim();
    const plainBody = removeEnDash(translation.body)
      .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[#>*_`~-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const automaticExcerpt = plainBody.length > 180
      ? `${plainBody.slice(0, 180).replace(/\s+\S*$/, '').trim()}…`
      : plainBody;
    return {
      id: post.id,
      title: removeEnDash(translation.title),
      excerpt: authoredExcerpt || automaticExcerpt,
      body: removeEnDash(translation.body),
      author: removeEnDash(post.author),
      category: removeEnDash(post.category),
      coverImage: post.coverImage,
      publishedAt: post.publishedAt?.toISOString() ?? null,
      createdAt: post.createdAt.toISOString(),
      readingTime: formatReadingTime(translation.body, loc),
      likes: post.likes,
      shares: post.shares,
    };
  }).sort((a, b) => {
    const dateA = new Date(a.publishedAt ?? a.createdAt).getTime();
    const dateB = new Date(b.publishedAt ?? b.createdAt).getTime();
    return dateB - dateA;
  });

  return (
    <div className="overflow-hidden">

      {/* ── HERO ── */}
      <section data-header-hero data-header-contrast="light" className="relative min-h-[48svh] sm:min-h-[38vh] flex items-center sm:items-end overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#110808] via-[#1f0d0d] to-brand-dark" />
        <div className="absolute inset-0 opacity-50 bg-[radial-gradient(circle_at_20%_30%,rgba(233,140,11,0.22),transparent_50%)]" />
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_85%_80%,rgba(140,26,26,0.5),transparent_45%)]" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.7) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.7) 1px,transparent 1px)`,
            backgroundSize: '64px 64px',
          }}
        />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-10 sm:pb-14 pt-24 sm:pt-28 w-full">
          <RevealOnScroll>
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.3em] text-accent mb-4">
              {t.eyebrow}
            </p>
            <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-white font-display leading-[1.02] max-w-3xl">
              {t.title}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/65 max-w-xl leading-relaxed">
              {t.intro}
            </p>
          </RevealOnScroll>
        </div>
      </section>

      {/* ── ARTICLES ── */}
      <section className="bg-[#faf8f4] py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">

          {posts.length === 0 ? (
            /* Coming soon si aucun article publié */
            <div className="border-y border-[#ded8cd] py-20 text-center">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#8c1a1a]">{t.comingSoon}</p>
              <p className="mx-auto max-w-xl px-4 text-lg leading-8 text-[#554c43]">{t.comingSoonBody}</p>
            </div>
          ) : (
            <BlogImpactExplorer
              locale={loc}
              posts={listingPosts}
              labels={{ all: t.all, featured: t.featured, readMore: t.readMore, noResults: t.noResults, clear: t.clear, archive: t.archive, openImage: t.openImage }}
            />
          )}
        </div>
      </section>

      {/* ── STATS ── */}
      {dbStats && dbStats.length > 0 && <section className="relative overflow-hidden py-12 sm:py-14">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-dark via-primary to-primary-dark" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <p className="mb-8 text-center text-xs font-semibold uppercase tracking-[0.3em] text-accent/90">{t.statsLabel}</p>
          <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-3 lg:grid-cols-6 lg:gap-3">
            {dbStats.map((stat, index) => (
              <AnimatedStat
                key={`${stat.label}-${index}`}
                value={stat.value}
                prefix={/speaker|intervenant|teilnehm|participant/i.test(stat.label) ? '+' : ''}
                suffix={stat.suffix}
                label={stat.label}
                complement={stat.complement}
                icon={stat.icon}
                locale={loc}
                tone="dark"
                className="h-full rounded-xl border-white/10 bg-white/[0.06] px-2.5 py-3 shadow-sm sm:px-3 sm:py-4"
              />
            ))}
          </div>
        </div>
      </section>}

    </div>
  );
}
