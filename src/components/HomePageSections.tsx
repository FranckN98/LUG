'use client';

import React from 'react';
import Link from 'next/link';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import { SectionHeading } from '@/components/SectionHeading';
import { AnimatedStat } from '@/components/AnimatedStat';
import { PhotoStrip } from '@/components/PhotoStrip';
import type { HomeCopy } from '@/content/home';
import type { HomeFormatsCopy } from '@/content/home-formats';
import type { Locale } from '@/i18n/config';
import { whoWeAreHref } from '@/lib/whoWeAreRoutes';
import { BusinessTourVideoPlayer } from '@/components/BusinessTourVideoPlayer';
import { HomeFormatsSection } from '@/components/HomeFormatsSection';
import { HomeTopicsSection } from '@/components/HomeTopicsSection';
import { HomeSponsorsMarquee } from '@/components/HomeSponsorsMarquee';
import { BUSINESS_TOUR_HOME_VIDEO_ID } from '@/content/business-tour';

/* ── Decorative animated shapes (abstract, desktop only, non-intrusive) ──────────
   Rings, blobs, dots and rotating squares that gently float around a section.
   `tone` adapts opacity/colors for light vs. dark backgrounds.                    */
function FloatingShapes({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const ring = tone === 'dark' ? 'border-white/25' : 'border-primary/30';
  const ring2 = tone === 'dark' ? 'border-accent/40' : 'border-accent/45';
  const dot = tone === 'dark' ? 'bg-white/50' : 'bg-primary/40';
  const square = tone === 'dark' ? 'border-white/25' : 'border-accent/45';
  const blob =
    tone === 'dark'
      ? 'radial-gradient(circle, rgba(233,140,11,0.30) 0%, transparent 70%)'
      : 'radial-gradient(circle, rgba(233,140,11,0.22) 0%, transparent 70%)';

  return (
    <div className="pointer-events-none absolute inset-0 hidden overflow-hidden sm:block" aria-hidden>
      {/* soft glow blob */}
      <span
        className="shape-float-3 absolute right-[8%] top-[18%] h-48 w-48 rounded-full blur-2xl"
        style={{ background: blob }}
      />
      <span
        className="shape-float-2 absolute left-[6%] bottom-[14%] h-40 w-40 rounded-full blur-2xl"
        style={{ background: blob }}
      />
      {/* outlined rings */}
      <span className={`shape-float-1 absolute left-[7%] top-[22%] h-24 w-24 rounded-full border-2 ${ring}`} />
      <span
        className={`shape-float-2 absolute right-[12%] bottom-[18%] h-16 w-16 rounded-full border-2 ${ring2}`}
        style={{ animationDelay: '0.5s' }}
      />
      {/* rotating square */}
      <span
        className={`shape-float-3 absolute left-[16%] bottom-[24%] h-12 w-12 rounded-md border-2 ${square}`}
        style={{ animationDelay: '0.3s' }}
      />
      {/* floating dots */}
      <span className={`shape-sparkle absolute left-[42%] top-[14%] h-3 w-3 rounded-full ${dot}`} style={{ animationDelay: '0.2s' }} />
      <span className={`shape-sparkle absolute right-[28%] top-[38%] h-2.5 w-2.5 rounded-full ${dot}`} style={{ animationDelay: '0.7s' }} />
      <span className={`shape-sparkle absolute left-[26%] top-[56%] h-2 w-2 rounded-full ${dot}`} style={{ animationDelay: '1.2s' }} />
    </div>
  );
}

// Section "Moments" labels (inline — no need to touch home.ts)
const momentsCopy: Record<Locale, {
  title: string;
  region: string;
  carouselDescription: string;
  photoAlt: (current: number, total: number) => string;
  openImage: (current: number, total: number) => string;
  imagePosition: (current: number, total: number) => string;
  close: string;
  previous: string;
  next: string;
}> = {
  de: {
    title: 'Highlights vergangener Veranstaltungen',
    region: 'Höhepunkte vergangener Veranstaltungen',
    carouselDescription: 'Karussell',
    photoAlt: (current, total) => `Foto von einer Level Up in Germany Community-Veranstaltung ${current} von ${total}`,
    openImage: (current, total) => `Bild ${current} von ${total} vergrößern`,
    imagePosition: (current, total) => `Bild ${current} von ${total}`,
    close: 'Schließen',
    previous: 'Vorheriges Bild',
    next: 'Nächstes Bild',
  },
  en: {
    title: 'Past Event Highlights',
    region: 'Past event highlights',
    carouselDescription: 'carousel',
    photoAlt: (current, total) => `Level Up in Germany community event photo ${current} of ${total}`,
    openImage: (current, total) => `Enlarge image ${current} of ${total}`,
    imagePosition: (current, total) => `Image ${current} of ${total}`,
    close: 'Close',
    previous: 'Previous image',
    next: 'Next image',
  },
  fr: {
    title: 'Temps forts des événements passés',
    region: 'Temps forts des événements passés',
    carouselDescription: 'carrousel',
    photoAlt: (current, total) => `Photo d’un événement de la communauté Level Up in Germany, ${current} sur ${total}`,
    openImage: (current, total) => `Agrandir l’image ${current} sur ${total}`,
    imagePosition: (current, total) => `Image ${current} sur ${total}`,
    close: 'Fermer',
    previous: 'Image précédente',
    next: 'Image suivante',
  },
};

type Props = {
  t: HomeCopy;
  base: string;
  joinWhatsAppUrl: string;
  locale: Locale;
  communityPhotos?: Array<{ src: string; alt?: string }>;
  stats: HomeCopy['stats'];
  formats: HomeFormatsCopy;
  sponsors: Array<{ id: string; name: string; logoUrl: string; websiteUrl?: string | null; logoZoom?: number }>;
};

export function HomePageSections({ t, base, joinWhatsAppUrl, locale, communityPhotos, stats, formats, sponsors }: Props) {
  const moments = momentsCopy[locale];
  const photos = communityPhotos ?? [];
  const visionTitleParts = t.visionTitle.split(/(?<=\.)\s+/);
  const missionTitleParts = t.missionTitle.split(/(?<=\.)\s+/);
  const businessTourEpisodes = [
    {
      videoId: 'pBsKIKgfYSo',
      title: 'Créer sa marque de vin : dans les coulisses avec Arnaud Djoumbou de Cave des Montagnes #4',
    },
    {
      videoId: 'ErXAl7SEKlM',
      title: 'Comment elle a fait du Bissap et du kossam une marque qui dépasse les frontières',
    },
    {
      videoId: 'ydIX4BLidUU',
      title: 'Comment Audrey a transformé sa passion en entreprise artisanale',
    },
  ];

  return (
    <>
      {/* Shared background block for the KPI banner and formats section */}
      <div
        className="relative isolate flex min-h-[88vh] flex-col overflow-hidden bg-[#f2efe8] text-[#1a1a1a] sm:min-h-screen"
      >
        <div className="pointer-events-none absolute top-0 left-1/4 h-72 w-96 rounded-full bg-accent/8 blur-[80px]" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-60 w-80 rounded-full bg-primary/8 blur-[70px]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/5 blur-[100px]" />
        <div className="relative z-10">
          {/* Proof points — first section immediately after the hero */}
          <RevealOnScroll className="px-4 pt-5 text-center sm:px-6 sm:pt-7">
            <h2 className="font-display text-2xl font-semibold text-[#1a1a1a] sm:text-3xl">
              {locale === 'fr' ? 'Nos chiffres depuis 2025' : locale === 'de' ? 'Unsere Zahlen seit 2025' : 'Our numbers since 2025'}
            </h2>
          </RevealOnScroll>
          <section className="flex shrink-0 items-center py-3 sm:py-4 lg:py-5">
            <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-x-3 gap-y-2 px-4 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-3 sm:px-6 lg:grid-cols-4 lg:gap-3 xl:grid-cols-7">
              {stats.slice(0, 7).map((stat, index) => (
                <RevealOnScroll key={`${index}-${stat.label}`} delayMs={index * 55} className="h-full">
                  <AnimatedStat
                    value={stat.value}
                    prefix={/speaker|intervenant|teilnehm|participant|exhibitor|aussteller|exposant/i.test(stat.label) ? '+' : ''}
                    suffix={stat.suffix}
                    label={stat.label}
                    complement={stat.complement}
                    icon={stat.icon}
                    locale={locale}
                    tone="light"
                    className="h-full rounded-xl border-black/10 bg-white/70 px-2.5 py-3 shadow-sm sm:px-3 sm:py-4"
                  />
                </RevealOnScroll>
              ))}
            </div>
          </section>

          <HomeFormatsSection content={formats} locale={locale} />
        </div>
      </div>

      {/* Vision + mission: one shared composition on the story-section background */}
      <section className="relative isolate overflow-hidden bg-[#f2efe8] py-20 text-[#1a1a1a] sm:py-24 lg:py-28">
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(ellipse_80%_60%_at_50%_100%,rgba(233,140,11,0.10),transparent)]" />
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_60%_50%_at_0%_50%,rgba(140,26,26,0.08),transparent)]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <RevealOnScroll className="relative">
            <span className="vision-quote-mark pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 select-none font-display text-[13rem] font-bold leading-[0.7] text-accent/[0.12] sm:top-0 sm:text-[18rem]" aria-hidden="true">“</span>
            <p className="vision-heading-kicker relative z-10 mb-6 text-center text-xs font-semibold uppercase tracking-[0.3em] text-accent sm:mb-8">
              {locale === 'fr' ? 'Notre ambition commune' : locale === 'de' ? 'Unsere gemeinsame Ambition' : 'Our shared ambition'}
            </p>
            <h2 className="relative z-10 mx-auto max-w-6xl text-center font-display text-3xl font-semibold leading-[1.14] text-[#1a1a1a] text-balance sm:text-4xl md:text-5xl lg:text-6xl">
              <span className="vision-heading-line block" style={{ animationDelay: '100ms' }}>
                <span className="vision-heading-accent">{locale === 'fr' ? 'Connecter' : locale === 'de' ? 'Talente verbinden.' : 'Connect talents.'}</span>{locale === 'fr' ? ' les talents.' : ''}
              </span>
              <span className="vision-heading-line mt-2 block sm:mt-3" style={{ animationDelay: '240ms' }}>
                <span className="vision-heading-accent">{locale === 'fr' ? 'Transmettre' : locale === 'de' ? 'Erfahrung weitergeben.' : 'Pass on experience.'}</span>{locale === 'fr' ? ' l’expérience.' : ''}
              </span>
              <span className="vision-heading-line mt-2 block sm:mt-3" style={{ animationDelay: '380ms' }}><span className="vision-heading-accent">{locale === 'fr' ? 'Faire grandir' : locale === 'de' ? 'Ambitionen wachsen lassen.' : 'Grow ambition.'}</span>{locale === 'fr' ? ' les ambitions.' : ''}</span>
            </h2>
          </RevealOnScroll>

          <div className="mx-auto mt-12 grid max-w-6xl gap-10 border-t border-black/10 pt-9 sm:mt-14 sm:grid-cols-2 sm:gap-12 sm:pt-12 lg:mt-16 lg:gap-20">
            <RevealOnScroll delayMs={80}>
              <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-accent"><span className="h-px w-8 bg-accent" />{t.visionEyebrow}</p>
              <h3 className="vision-card-title font-display text-2xl font-semibold leading-snug text-[#1a1a1a] text-balance sm:text-3xl">
                <span className="vision-heading-accent">{visionTitleParts[0]}</span>{visionTitleParts.length > 1 ? ` ${visionTitleParts.slice(1).join(' ')}` : ''}
              </h3>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#51483f] sm:text-lg">{t.visionBody}</p>
            </RevealOnScroll>

            <RevealOnScroll delayMs={150}>
              <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-accent"><span className="h-px w-8 bg-accent" />{t.missionEyebrow}</p>
              <h3 className="vision-card-title font-display text-2xl font-semibold leading-snug text-[#1a1a1a] text-balance sm:text-3xl">
                <span className="vision-heading-accent">{missionTitleParts[0]}</span>{missionTitleParts.length > 1 ? ` ${missionTitleParts.slice(1).join(' ')}` : ''}
              </h3>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#51483f] sm:text-lg">{t.missionLead}</p>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* Level Up Business Tour (the homepage "Business and Career Tour" card links here) */}
      <section id="business-tour" className="relative scroll-mt-24 py-24 sm:py-36 overflow-hidden bg-[#0c0c0c] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_80%_50%,rgba(233,140,11,0.12),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_60%_at_10%_30%,rgba(140,26,26,0.18),transparent)]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left: text (5 cols) */}
            <div className="lg:col-span-5">
              <RevealOnScroll>
                <span className="inline-block text-xs font-bold uppercase tracking-[0.3em] text-accent mb-5">
                  {t.businessTourEyebrow}
                </span>
                <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-tight mb-4 text-balance">
                  {t.businessTourTitle}
                </h2>
                <p className="text-lg sm:text-xl font-medium text-accent/90 mb-6 leading-snug italic">
                  &ldquo;{t.businessTourTagline}&rdquo;
                </p>
                <p className="text-white/70 leading-relaxed mb-8 max-w-lg">
                  {t.businessTourBody}
                </p>
              </RevealOnScroll>
              <RevealOnScroll delayMs={80}>
                <ul className="space-y-3 mb-10">
                  {t.businessTourItems.map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-black text-xs font-bold">▶</span>
                      <span className="text-white/80 leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </RevealOnScroll>
            </div>

            {/* Right: large inline video player (7 cols) */}
            <RevealOnScroll delayMs={60} className="lg:col-span-7 w-full">
              <BusinessTourVideoPlayer videoId={BUSINESS_TOUR_HOME_VIDEO_ID} locale={locale} title={t.businessTourTitle} />

              <div className="mt-7 sm:mt-9">
                <h3 className="mb-4 text-center font-display text-xl font-semibold text-white sm:mb-5 sm:text-2xl">
                  {locale === 'fr' ? 'Découvrez les autres épisodes' : locale === 'de' ? 'Entdecke die weiteren Episoden' : 'Discover the other episodes'}
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
                  {businessTourEpisodes.map((episode) => (
                    <a
                      key={episode.videoId}
                      href={`https://www.youtube.com/watch?v=${episode.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${episode.title} — ${locale === 'fr' ? 'ouvrir la vidéo sur YouTube' : locale === 'de' ? 'Video auf YouTube öffnen' : 'open video on YouTube'}`}
                      className="group min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.22)] transition duration-300 hover:-translate-y-1 hover:border-accent/50 hover:bg-white/[0.07] hover:shadow-[0_18px_42px_rgba(233,140,11,0.16)] motion-reduce:transform-none motion-reduce:transition-none"
                    >
                      <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://i.ytimg.com/vi/${episode.videoId}/hqdefault.jpg`}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none"
                        />
                        <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-black/10 transition-colors group-hover:from-black/60" />
                        <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-dark text-black shadow-[0_6px_22px_rgba(233,140,11,0.45)] ring-1 ring-white/35 transition duration-300 group-hover:scale-110 sm:h-12 sm:w-12">
                          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-5 w-5 translate-x-[1px]">
                            <path d="M8 5.5v13a1 1 0 0 0 1.54.84l10-6.5a1 1 0 0 0 0-1.68l-10-6.5A1 1 0 0 0 8 5.5Z" />
                          </svg>
                        </span>
                      </div>
                      <p className="px-1.5 pb-2 pt-2.5 text-left text-[11px] font-semibold leading-snug text-white/85 transition-colors group-hover:text-white sm:px-2 sm:text-sm">
                        {episode.title}
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      <HomeTopicsSection locale={locale} />

      <HomeSponsorsMarquee sponsors={sponsors} locale={locale} />

      {/* Past event highlights and final CTA share the KPI/formats background. */}
      <div
        className="relative isolate overflow-hidden bg-[#f2efe8] text-[#1a1a1a]"
      >
        <div className="pointer-events-none absolute top-0 left-1/4 h-72 w-96 rounded-full bg-accent/8 blur-[80px]" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-60 w-80 rounded-full bg-primary/8 blur-[70px]" />
        <div className="relative z-10">
          {/* ——— PAST EVENT HIGHLIGHTS GALLERY ——— */}
          {photos.length > 0 && (
            <section className="peh" aria-labelledby="peh-title">
              <div className="peh-inner">
                <h2 id="peh-title" className="peh-title" data-reveal>
                  {moments.title}
                </h2>
                <PhotoStrip
                  photos={photos}
                  labels={{
                    region: moments.region,
                    carouselDescription: moments.carouselDescription,
                    photoAlt: moments.photoAlt,
                    openImage: moments.openImage,
                    imagePosition: moments.imagePosition,
                    close: moments.close,
                    previous: moments.previous,
                    next: moments.next,
                  }}
                />
              </div>
            </section>
          )}

          {/* Final CTA, directly after the highlights. */}
          <section className="relative overflow-hidden px-4 py-20 sm:px-6 sm:py-24 lg:py-28">
            <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
            <div className="pointer-events-none absolute -left-20 bottom-0 h-48 w-48 rounded-full bg-primary/15 blur-3xl" />
            <div className="relative mx-auto max-w-4xl text-center">
              <RevealOnScroll>
                <h2 className="font-display text-3xl font-semibold text-[#1a1a1a] text-balance sm:text-4xl md:text-5xl">{t.ctaBandTitle}</h2>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-[#51483f]">{t.ctaBandSubtitle}</p>
                <div className="mt-10 flex flex-wrap justify-center gap-3 sm:gap-4">
                  <Link
                    href={`${base}/membership`}
                    className="inline-flex min-w-[180px] items-center justify-center rounded-full bg-primary px-7 py-4 font-semibold text-white shadow-lg shadow-primary/20 transition-all duration-300 hover:bg-primary-light hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {t.ctaJoin}
                  </Link>
                  <Link
                    href={whoWeAreHref(locale)}
                    className="inline-flex min-w-[180px] items-center justify-center rounded-full border-2 border-primary/70 bg-white px-6 py-3.5 font-semibold text-primary transition-all duration-300 hover:bg-white/90 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {t.ctaMentor}
                  </Link>
                  <Link
                    href={`${base}/contact`}
                    className="inline-flex min-w-[180px] items-center justify-center rounded-full border border-[#1a1a1a]/20 bg-white/60 px-6 py-3.5 font-semibold text-[#1a1a1a] transition-all duration-300 hover:bg-white hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {t.ctaPartner}
                  </Link>
                  <Link
                    href={`${base}/sponsor-donate`}
                    className="inline-flex min-w-[180px] items-center justify-center rounded-full border-2 border-accent bg-accent/10 px-6 py-3.5 font-semibold text-accent transition-all duration-300 hover:bg-accent hover:text-brand-dark"
                  >
                    {t.ctaDonate}
                  </Link>
                  <Link
                    href={`${base}/become-a-speaker`}
                    className="inline-flex min-w-[180px] items-center justify-center rounded-full border border-[#1a1a1a]/20 bg-white/60 px-6 py-3.5 font-semibold text-[#1a1a1a] transition-all duration-300 hover:bg-white hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {locale === 'fr' ? 'Devenir intervenant' : locale === 'de' ? 'Speaker werden' : 'Become a speaker'}
                  </Link>
                </div>
              </RevealOnScroll>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
