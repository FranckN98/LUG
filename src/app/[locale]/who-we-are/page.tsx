import React from 'react';
import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import { CORE_TEAM_CATEGORIES, CORE_TEAM_MEMBERS } from '@/content/core-team';
import { whoWeAreContent, type WhoWeArePageCopy } from '@/content/who-we-are';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import { generateMetadataForPath } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { TeamDirectory } from '@/components/TeamDirectory';

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return generateMetadataForPath(props.params, '/who-we-are');
}

export default async function WhoWeArePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = (locale === 'de' || locale === 'en' || locale === 'fr' ? locale : 'de') as Locale;
  let t: WhoWeArePageCopy = whoWeAreContent[loc];

  try {
    const storedCopy = await prisma.whoWeAreContent.findUnique({ where: { locale: loc } });
    if (storedCopy) {
      const { id: _id, locale: _locale, createdAt: _createdAt, updatedAt: _updatedAt, ...pageCopy } = storedCopy;
      t = { ...whoWeAreContent[loc], ...pageCopy };
    }
  } catch {
    // Use the current translated copy until the content table is migrated.
  }

  // Fetch DB bios and merge with static data
  let dbRows: {
    name: string;
    roleDe: string | null;
    roleEn: string | null;
    roleFr: string | null;
    bioDe: string | null;
    bioEn: string | null;
    bioFr: string | null;
    linkedin: string | null;
    imageUrl: string | null;
  }[] = [];
  try {
    dbRows = await prisma.teamMember.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  } catch {
    // DB not yet migrated — use static data only
  }

  let publicCategories: { id: string; nameDe: string; nameEn: string; nameFr: string; sortOrder: number; memberNames: string[] }[] = [];

  try {
    const categoryRows = await prisma.teamCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { members: { select: { name: true } } },
    });
    publicCategories = categoryRows.length > 0
      ? categoryRows.map((category) => ({
        id: category.id,
        nameDe: category.nameDe,
        nameEn: category.nameEn,
        nameFr: category.nameFr,
        sortOrder: category.sortOrder,
        memberNames: category.members.map((member) => member.name),
      }))
      : CORE_TEAM_CATEGORIES;
  } catch {
    publicCategories = CORE_TEAM_CATEGORIES;
  }

  const staticMemberByName = new Map(CORE_TEAM_MEMBERS.map((member) => [member.name, member]));
  const sourceMembers = dbRows.length > 0
    ? dbRows.map((db) => {
        const fallback = staticMemberByName.get(db.name);
        return {
          name: db.name,
          image: db.imageUrl || fallback?.image || '/team/core-01.png',
          role: {
            de: db.roleDe ?? '',
            en: db.roleEn ?? '',
            fr: db.roleFr ?? '',
          },
          bio: { de: db.bioDe ?? '', en: db.bioEn ?? '', fr: db.bioFr ?? '' },
          linkedin: db.linkedin || undefined,
        };
      })
    : CORE_TEAM_MEMBERS;

  return (
    <div className="overflow-hidden">

      {/* ── HERO ── */}
      <section data-header-hero data-header-contrast="light" className="relative min-h-[52vh] sm:min-h-[60vh] flex items-end overflow-hidden">
        {/* Dark-red background with ambient glows */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#110808] via-[#1f0d0d] to-brand-dark" />
        <div className="absolute inset-0 opacity-50 bg-[radial-gradient(circle_at_20%_30%,rgba(233,140,11,0.22),transparent_50%)]" />
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_85%_80%,rgba(140,26,26,0.5),transparent_45%)]" />
        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)`,
            backgroundSize: '64px 64px',
          }}
        />
        {/* Large decorative number */}
        <span
          className="pointer-events-none select-none absolute right-6 top-1/2 -translate-y-1/2 text-[12rem] sm:text-[18rem] font-black leading-none text-white/[0.03]"
          aria-hidden
        >
          {t.heroWatermark}
        </span>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-12 sm:pb-16 pt-20 sm:pt-24 w-full">
          <RevealOnScroll>
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.3em] text-accent mb-4">
              {t.heroEyebrow}
            </p>
            <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-white text-balance leading-[1.02] max-w-3xl font-display">
              {t.title}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/65 max-w-xl leading-relaxed font-sans">
              {t.heroLead}
            </p>
          </RevealOnScroll>
        </div>
      </section>

      {/* ── TEAM GRID ── */}
      <section className="relative py-14 sm:py-20 overflow-hidden"
        style={{
          background: 'linear-gradient(160deg, #1a0a0a 0%, #2a1010 35%, #1a1a2e 70%, #0f0f1a 100%)',
        }}
      >
        {/* Ambient glows for depth */}
        <div className="pointer-events-none absolute top-0 left-1/4 w-96 h-72 bg-accent/8 blur-[80px] rounded-full" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 w-80 h-60 bg-primary/15 blur-[70px] rounded-full" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-48 bg-accent/4 blur-[100px] rounded-full" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <RevealOnScroll>
            <TeamDirectory members={sourceMembers} locale={loc} categories={publicCategories} allLabel={t.allCategoriesLabel} filterLabel={t.teamFilterLabel} />
          </RevealOnScroll>
        </div>
      </section>

      {/* ── STORY ── */}
      <section className="relative py-24 sm:py-32 overflow-hidden">
        {/* Background: dark warm */}
        <div className="absolute inset-0 bg-[#0d0806]" />
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_80%_60%_at_50%_100%,rgba(233,140,11,0.12),transparent)]" />
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_60%_50%_at_0%_50%,rgba(140,26,26,0.3),transparent)]" />

        {/* Giant decorative word */}
        <span
          className="pointer-events-none select-none absolute -bottom-8 right-0 text-[10rem] sm:text-[16rem] font-black leading-none text-white/[0.025] tracking-tighter"
          aria-hidden
        >
          {t.storyWatermark}
        </span>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6">

          {/* Eyebrow */}
          <RevealOnScroll>
            <div className="flex items-center gap-4 mb-14">
              <div className="h-px w-10 bg-accent" />
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
                {t.storyHeading}
              </p>
            </div>
          </RevealOnScroll>

          {/* Central quote — full width, massive */}
          <RevealOnScroll delayMs={60}>
            <blockquote className="text-3xl sm:text-4xl md:text-5xl font-display font-semibold text-white leading-[1.2] text-balance mb-10 max-w-3xl">
              <span className="text-accent">&ldquo;</span>
              {t.storyHighlight}
              <span className="text-accent">&rdquo;</span>
            </blockquote>
            <div className="h-[2px] w-20 bg-gradient-to-r from-accent to-primary mb-14" />
          </RevealOnScroll>

          {/* Two-column body text */}
          <div className="grid sm:grid-cols-2 gap-8 sm:gap-16">
            <RevealOnScroll delayMs={100}>
              <div className="space-y-5">
                <p className="text-base sm:text-lg text-white/70 leading-relaxed">{t.storyLeftFirst}</p>
                <p className="text-base sm:text-lg text-white/70 leading-relaxed">{t.storyLeftSecond}</p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={160}>
              <div className="space-y-5">
                <p className="text-base sm:text-lg text-white/70 leading-relaxed">{t.storyRightFirst}</p>
                <p className="text-base sm:text-lg font-semibold text-accent leading-relaxed">{t.storyRightSecond}</p>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* ── VISION — full-bleed dark ── */}
      <section className="relative py-20 sm:py-28 overflow-hidden text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-[#110808] via-[#1f0d0d] to-brand-dark" />
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_70%_30%,rgba(233,140,11,0.2),transparent_50%)]" />
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_20%_80%,rgba(140,26,26,0.4),transparent_45%)]" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <RevealOnScroll>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-accent mb-6">
              {t.visionHeading}
            </p>
          </RevealOnScroll>

          <RevealOnScroll delayMs={80}>
            <div className="max-w-3xl">
              <p className="text-2xl sm:text-3xl md:text-4xl font-display font-semibold text-white leading-snug text-balance">
                {t.visionLead}
                <span className="text-accent">{t.visionEmphasisOne}</span>
                {t.visionMiddle}
                <span className="text-accent">{t.visionEmphasisTwo}</span>
                {t.visionEnding}
              </p>
              <div className="mt-8 h-px bg-gradient-to-r from-accent/60 via-primary/40 to-transparent" />
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="relative overflow-hidden bg-[#f7f3ed] py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">{t.visionHeading}</h2>
            <p className="mt-4 leading-relaxed text-gray-700">{loc === 'fr' ? 'Un écosystème où la communauté africaine et les personnes d’origine africaine en Allemagne trouvent leur place, font rayonner leurs talents et ouvrent de nouvelles perspectives aux générations suivantes.' : loc === 'de' ? 'Ein Ökosystem, in dem die afrikanische Community und Menschen afrikanischer Herkunft in Deutschland ihren Platz finden, ihre Talente sichtbar machen und neue Perspektiven für kommende Generationen eröffnen.' : 'An ecosystem where the African community and people of African descent in Germany find their place, make their talents shine and open new perspectives for generations to come.'}</p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">{t.missionHeading}</h2>
            <p className="mt-4 leading-relaxed text-gray-700">{t.missionBody}</p>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="relative py-16 sm:py-20 bg-gradient-to-br from-white via-orange-50/40 to-white overflow-hidden">
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-44 w-44 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <RevealOnScroll>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-accent mb-4">
              {t.ctaEyebrow}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-brand-dark mb-6 text-balance">
              {t.ctaHeading}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <Link
                href={`/${loc}/contact`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 hover:bg-primary-light hover:scale-[1.02] active:scale-[0.98] transition-all duration-300"
              >
                {t.ctaContactLabel} →
              </Link>
              <Link
                href={`/${loc}/membership`}
                className="group inline-flex items-center justify-center gap-2 rounded-full border-2 border-accent bg-white px-8 py-3.5 text-sm font-semibold text-accent-dark shadow-sm hover:bg-accent hover:text-black hover:scale-[1.02] hover:shadow-lg hover:shadow-accent/30 active:scale-[0.98] transition-all duration-300"
              >
                <span aria-hidden className="text-base leading-none">★</span>
                {t.ctaMembershipLabel}
              </Link>
            </div>
          </RevealOnScroll>
        </div>
      </section>

    </div>
  );
}
