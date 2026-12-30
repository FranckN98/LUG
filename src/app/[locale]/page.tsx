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
  const communityPhotos = await getPublicCommunityGallery();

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

  try {
    // Hero slides
    const heroSlides = await prisma.heroSlide.findMany({
      where: { isActive: true },
      orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    if (heroSlides.length > 0) {
      heroImages = heroSlides.map((s) => s.imageUrl);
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
  const heroTitle = 'LEVEL UP IN GERMANY';
  const heroIntro = t.heroIntro;
  const heroSubtitle = t.heroSubtitle;
  const primaryButton = {
    label: loc === 'fr' ? 'Être informé de la prochaine édition' : loc === 'de' ? 'Über die nächste Ausgabe informiert werden' : 'Hear about the next edition',
    href: `${base}/buy-ticket`,
  };
  const buttons = [{
    label: loc === 'fr' ? 'Rejoins notre chaîne WhatsApp' : loc === 'de' ? 'Tritt unserem WhatsApp-Kanal bei' : 'Join our WhatsApp channel',
    href: joinWhatsAppUrl,
    openInNewTab: true,
  }];

  // ── Hero eyebrow (hardcoded, trilingual) ───────────────────────────────────
  const HERO_EYEBROW: Record<Locale, string> = {
    fr: 'Dare to be different',
    de: 'Dare to be different',
    en: 'Dare to be different',
  };

  return (
    <>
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

