import React from 'react';
import HeroCarousel from '@/components/HeroCarousel';
import { HomePageSections } from '@/components/HomePageSections';
import type { Locale } from '@/i18n/config';
import { homeContent } from '@/content/home';
import { homeFormatsContent, type HomeFormatsCopy } from '@/content/home-formats';
import { getWhatsAppJoinUrl } from '@/config/whatsapp';
import { generateMetadataForPath } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { getPublicCommunityGallery } from '@/lib/communityGallery';
import { getPublicEventGallery } from '@/lib/eventGallery';
import { DEFAULT_HERO_IMAGES } from '@/lib/heroDefaults';
import { pickLocalized, type CountdownLocale } from '@/lib/countdown';
import { getHomeStats } from '@/lib/siteStats';
import { partners2025 } from '@/content/partners';
import { christmasTheme } from '@/config/christmasTheme';
import { ChristmasSnowfall } from '@/components/ChristmasSnowfall';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return generateMetadataForPath(props.params, '');
}

export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const loc = (locale === 'de' || locale === 'en' || locale === 'fr' ? locale : 'en') as Locale;
  const t = homeContent[loc];
  const stats = await getHomeStats(loc) ?? t.stats;
  let homeSponsors: Array<{ id: string; name: string; logoUrl: string; websiteUrl?: string | null; logoZoom?: number }> = [];
  try {
    const partnerCount = await prisma.partner.count();
    if (partnerCount > 0) {
      homeSponsors = await prisma.partner.findMany({
        where: { visible: true, logoUrl: { not: '' } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, name: true, logoUrl: true, websiteUrl: true, logoZoom: true },
      });
    } else {
      homeSponsors = partners2025.map((partner, index) => ({
        id: partner.name,
        name: partner.name,
        logoUrl: partner.logo,
        websiteUrl: partner.website,
        logoZoom: 1,
      }));
    }
  } catch {
    homeSponsors = partners2025.map((partner) => ({
      id: partner.name,
      name: partner.name,
      logoUrl: partner.logo,
      websiteUrl: partner.website,
      logoZoom: 1,
    }));
  }
  let formats: HomeFormatsCopy = homeFormatsContent[loc];
  const base = `/${loc}`;
  const joinWhatsAppUrl = getWhatsAppJoinUrl(loc);
  const [communityPhotos, christmasConfig] = await Promise.all([
    getPublicCommunityGallery(),
    prisma.siteConfig.findUnique({
      where: { id: 'singleton' },
      select: { christmasThemeEnabled: true },
    }).catch(() => null),
  ]);
  const christmasThemeEnabled = christmasConfig?.christmasThemeEnabled ?? christmasTheme.defaultEnabled;

  try {
    const [sectionCopy, cardRows] = await Promise.all([
      prisma.homeFormatsContent.findUnique({ where: { locale: loc } }),
      prisma.homeFormatCard.findMany({ orderBy: { slot: 'asc' } }),
    ]);
    const savedBySlot = new Map(cardRows.map((card) => [card.slot, card]));
    formats = {
      title: sectionCopy?.title ?? formats.title,
      subtitle: loc === 'de' ? '' : sectionCopy?.subtitle ?? formats.subtitle,
      cards: formats.cards.map((fallback) => {
        const card = savedBySlot.get(fallback.slot);
        if (!card) return fallback;
        const suffix = loc.charAt(0).toUpperCase() + loc.slice(1);
        return {
          slot: card.slot,
          title: card[`title${suffix}` as 'titleFr' | 'titleDe' | 'titleEn'],
          subtitle: card[`subtitle${suffix}` as 'subtitleFr' | 'subtitleDe' | 'subtitleEn'],
          description: card[`description${suffix}` as 'descriptionFr' | 'descriptionDe' | 'descriptionEn'],
          imageUrl: card.imageUrl,
          focalPointX: card.focalPointX,
          focalPointY: card.focalPointY,
          altText: card[`altText${suffix}` as 'altTextFr' | 'altTextDe' | 'altTextEn'],
        };
      }) as HomeFormatsCopy['cards'],
    };
  } catch {
    // Keep the trilingual placeholder content until the new admin content is available.
  }

  // ── Hero images ─────────────────────────────────────────────────────────────
  let heroImages: string[] = [];

  // ── DB-driven hero slides ───────────────────────────────────────────────────
  let dbHeroTitle: string | null = null;

  // ── DB-driven buttons ───────────────────────────────────────────────────────
  let dbPrimaryButton: { label: string; href: string; colorVariant?: string } | null = null;
  let dbButtons: { label: string; href: string; colorVariant?: string; openInNewTab?: boolean }[] = [];
  let hasDbButtons = false;

  try {
    // Hero slides
    const heroSlides = await prisma.heroSlide.findMany({
      where: { isActive: true },
      orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    if (heroSlides.length > 0) {
      heroImages = heroSlides.map((s) => s.imageUrl);
      // Use the main (first) slide's locale-specific title if set
      const mainSlide = heroSlides[0];
      const titleKey = `title${loc.charAt(0).toUpperCase()}${loc.slice(1)}` as 'titleFr' | 'titleDe' | 'titleEn';
      dbHeroTitle = (mainSlide[titleKey] ?? null) || null;
    } else {
      // Fall back to media-based hero images (legacy behaviour)
      const rows = await prisma.media.findMany({
        where: { category: 'hero' },
        orderBy: { createdAt: 'asc' },
      });
      if (rows.length === 0) {
        await prisma.media.createMany({
          data: DEFAULT_HERO_IMAGES.map((url, index) => ({
            filename: `hero-default-${index + 1}`,
            url,
            altText: '',
            category: 'hero',
            size: null,
            mimeType: null,
          })),
        });
        heroImages = DEFAULT_HERO_IMAGES;
      } else {
        heroImages = rows.map((r) => r.url);
      }
    }

    // Home buttons
    const homeButtons = await prisma.homeButton.findMany({
      where: { isActive: true },
      orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }],
    });

    if (homeButtons.length > 0) {
      hasDbButtons = true;
      const labelKey = `label${loc.charAt(0).toUpperCase()}${loc.slice(1)}` as 'labelFr' | 'labelDe' | 'labelEn';
      const primary = homeButtons.find((b) => b.isPrimary);
      const rest = homeButtons.filter((b) => !b.isPrimary);

      if (primary) {
        const href =
          primary.linkType === 'internal' ? `${base}${primary.linkTarget}` : primary.linkTarget;
        dbPrimaryButton = { label: primary[labelKey] || primary.labelEn, href, colorVariant: primary.colorVariant };
      }
      dbButtons = rest.map((b) => ({
        label: b[labelKey] || b.labelEn,
        href: b.linkType === 'internal' ? `${base}${b.linkTarget}` : b.linkTarget,
        colorVariant: b.colorVariant,
        openInNewTab: b.openInNewTab,
      }));
    }
  } catch {
    // DB not available — fall through to all defaults
  }

  // ── Countdown (optional, admin-controlled) ─────────────────────────────────
  let countdownProp:
    | { targetDate: string; locale: CountdownLocale; title: string | null; subtitle: string | null; endedMessage: string | null }
    | null = null;
  let countdownHidesSubtitle = false;
  try {
    const cd = await prisma.countdownConfig.findUnique({ where: { id: 'singleton' } });
    if (cd && cd.isActive && cd.targetDate) {
      const { title, subtitle, endedMessage } = pickLocalized(cd, loc as CountdownLocale);
      countdownProp = {
        targetDate: cd.targetDate.toISOString(),
        locale: loc as CountdownLocale,
        title,
        subtitle,
        endedMessage,
      };
      countdownHidesSubtitle = cd.hideHeroSubtitle;
    }
  } catch {
    // ignore — countdown is purely optional
  }

  // ── Resolved props ──────────────────────────────────────────────────────────
  const heroTitle = dbHeroTitle || t.heroTitle;
  const heroIntro = t.heroIntro;
  const heroSubtitle = t.heroSubtitle;
  const primaryButton = hasDbButtons && dbPrimaryButton
    ? dbPrimaryButton
    : { label: t.heroBtnJoin, href: `${base}/contact` };
  const buttons = hasDbButtons
    ? dbButtons
    : [
        { label: t.heroBtnAttend, href: `${base}/events` },
      ];

  // ── Hero eyebrow (hardcoded, trilingual) ───────────────────────────────────
  const HERO_EYEBROW: Record<Locale, string> = {
    fr: 'Dare to be different',
    de: 'Dare to be different',
    en: 'Dare to be different',
  };

  return (
    <>
      {christmasThemeEnabled && <ChristmasSnowfall />}
      <HeroCarousel
        images={heroImages}
        tagline={HERO_EYEBROW[loc]}
        title={heroTitle}
        intro={countdownHidesSubtitle ? undefined : heroIntro}
        subtitle={countdownHidesSubtitle ? undefined : heroSubtitle}
        stats={stats}
        primaryButton={primaryButton}
        buttons={buttons}
        autoplayInterval={6000}
        countdown={countdownProp}
        christmasThemeEnabled={christmasThemeEnabled}
      />
      <HomePageSections
        t={t}
        base={base}
        joinWhatsAppUrl={joinWhatsAppUrl}
        locale={loc}
        communityPhotos={communityPhotos}
        stats={stats}
        formats={formats}
        sponsors={homeSponsors}
      />
    </>
  );
}

