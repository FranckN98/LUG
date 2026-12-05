'use client';

import React from 'react';
import Link from 'next/link';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import { SectionHeading } from '@/components/SectionHeading';
import { PremiumSurfaceCard } from '@/components/PremiumSurfaceCard';
import { AnimatedStat } from '@/components/AnimatedStat';
import { PhotoStrip } from '@/components/PhotoStrip';
import type { HomeCopy } from '@/content/home';
import { programHref } from '@/content/home';
import type { HomeFormatsCopy } from '@/content/home-formats';
import type { Locale } from '@/i18n/config';
import { whoWeAreHref } from '@/lib/whoWeAreRoutes';
import { BusinessTourVideoPlayer } from '@/components/BusinessTourVideoPlayer';
import { HomeFormatsSection } from '@/components/HomeFormatsSection';

function IconUsers() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function IconRocket() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  );
}

function IconBriefcase() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}

const profileIcons = [<IconUsers key="u" />, <IconRocket key="r" />, <IconBriefcase key="b" />];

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
  eyebrow: string;
  title: string;
  intro: string;
  region: string;
  carouselDescription: string;
  advanceFrom: (photo: string) => string;
}> = {
  de: {
    eyebrow: 'Vergangene Veranstaltungen',
    title: 'Momente, die uns verbinden',
    intro: 'Ein Rückblick auf Veranstaltungen, Begegnungen und Ideen, die unsere Community stärken.',
    region: 'Höhepunkte vergangener Veranstaltungen',
    carouselDescription: 'Karussell',
    advanceFrom: (photo) => `Weiter zum nächsten Foto nach: ${photo}`,
  },
  en: {
    eyebrow: 'Past Events',
    title: 'Moments That Bring Us Together',
    intro: 'A look back at the events, people and ideas shaping our community.',
    region: 'Past event highlights',
    carouselDescription: 'carousel',
    advanceFrom: (photo) => `Advance to the next photo after: ${photo}`,
  },
  fr: {
    eyebrow: 'Événements passés',
    title: 'Les moments qui nous rassemblent',
    intro: 'Retour sur les événements, les rencontres et les idées qui font grandir notre communauté.',
    region: 'Temps forts des événements passés',
    carouselDescription: 'carrousel',
    advanceFrom: (photo) => `Passer à la photo suivante après : ${photo}`,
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
};

export function HomePageSections({ t, base, joinWhatsAppUrl, locale, communityPhotos, stats, formats }: Props) {
  const moments = momentsCopy[locale];
  const photos = communityPhotos ?? [];
  const visionTitleParts = t.visionTitle.split(/(?<=\.)\s+/);
  const missionTitleParts = t.missionTitle.split(/(?<=\.)\s+/);
  const businessTourEpisodes = [
    {
      videoId: 'pBsKIKgfYSo',
      title: 'Créer sa marque de vin : dans les coulisses avec Arnaud Djoumbou de la Cave des Montagnes #4',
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
        className="relative isolate flex min-h-[88vh] flex-col overflow-hidden text-white sm:min-h-screen"
        style={{ background: 'linear-gradient(160deg, #1a0a0a 0%, #2a1010 35%, #1a1a2e 70%, #0f0f1a 100%)' }}
      >
        <div className="pointer-events-none absolute top-0 left-1/4 h-72 w-96 rounded-full bg-accent/8 blur-[80px]" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-60 w-80 rounded-full bg-primary/15 blur-[70px]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/4 blur-[100px]" />
        <div className="relative z-10">
          {/* Proof points — first section immediately after the hero */}
          <section className="flex shrink-0 items-center py-3 sm:py-4 lg:py-5">
            <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-x-3 gap-y-2 px-4 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-3 sm:px-6 lg:grid-cols-6 lg:gap-3">
              {stats.slice(0, 6).map((stat, index) => (
                <RevealOnScroll key={`${index}-${stat.label}`} delayMs={index * 55} className="h-full">
                  <AnimatedStat
                    value={stat.value}
                    prefix="+"
                    suffix={stat.suffix}
                    label={stat.label}
                    complement={stat.complement}
                    icon={stat.icon}
                    locale={locale}
                    className="h-full rounded-xl border-white/10 bg-white/[0.045] px-2.5 py-3 shadow-none sm:px-3 sm:py-4"
                  />
                </RevealOnScroll>
              ))}
            </div>
          </section>

          <HomeFormatsSection content={formats} locale={locale} />
        </div>
      </div>

      {/* Vision + mission: one shared composition on the story-section background */}
      <section className="relative isolate overflow-hidden py-20 text-white sm:py-24 lg:py-28">
        <div className="absolute inset-0 bg-[#0d0806]" />
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_80%_60%_at_50%_100%,rgba(233,140,11,0.12),transparent)]" />
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_60%_50%_at_0%_50%,rgba(140,26,26,0.3),transparent)]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <RevealOnScroll className="relative">
            <span className="vision-quote-mark pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 select-none font-display text-[13rem] font-bold leading-[0.7] text-accent/[0.12] sm:top-0 sm:text-[18rem]" aria-hidden="true">“</span>
            <p className="vision-heading-kicker relative z-10 mb-6 text-center text-xs font-semibold uppercase tracking-[0.3em] text-accent sm:mb-8">
              {locale === 'fr' ? 'Notre ambition commune' : locale === 'de' ? 'Unsere gemeinsame Ambition' : 'Our shared ambition'}
            </p>
            <h2 className="relative z-10 mx-auto max-w-6xl text-center font-display text-3xl font-semibold leading-[1.14] text-balance sm:text-4xl md:text-5xl lg:text-6xl">
              <span className="vision-heading-line block" style={{ animationDelay: '100ms' }}>
                <span className="vision-heading-accent">{locale === 'fr' ? 'Connecter' : locale === 'de' ? 'Talente verbinden.' : 'Connect talents.'}</span>{locale === 'fr' ? ' les talents.' : ''}
              </span>
              <span className="vision-heading-line mt-2 block sm:mt-3" style={{ animationDelay: '240ms' }}>
                <span className="vision-heading-accent">{locale === 'fr' ? 'Transmettre' : locale === 'de' ? 'Erfahrung weitergeben.' : 'Pass on experience.'}</span>{locale === 'fr' ? ' l’expérience.' : ''}
              </span>
              <span className="vision-heading-line mt-2 block sm:mt-3" style={{ animationDelay: '380ms' }}><span className="vision-heading-accent">{locale === 'fr' ? 'Faire grandir' : locale === 'de' ? 'Ambitionen wachsen lassen.' : 'Grow ambition.'}</span>{locale === 'fr' ? ' les ambitions.' : ''}</span>
            </h2>
          </RevealOnScroll>

          <div className="mx-auto mt-12 grid max-w-6xl gap-10 border-t border-white/10 pt-9 sm:mt-14 sm:grid-cols-2 sm:gap-12 sm:pt-12 lg:mt-16 lg:gap-20">
            <RevealOnScroll delayMs={80}>
              <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-accent"><span className="h-px w-8 bg-accent" />{t.visionEyebrow}</p>
              <h3 className="vision-card-title font-display text-2xl font-semibold leading-snug text-white text-balance sm:text-3xl">
                <span className="vision-heading-accent">{visionTitleParts[0]}</span>{visionTitleParts.length > 1 ? ` ${visionTitleParts.slice(1).join(' ')}` : ''}
              </h3>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">{t.visionBody}</p>
            </RevealOnScroll>

            <RevealOnScroll delayMs={150}>
              <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.28em] text-accent"><span className="h-px w-8 bg-accent" />{t.missionEyebrow}</p>
              <h3 className="vision-card-title font-display text-2xl font-semibold leading-snug text-white text-balance sm:text-3xl">
                <span className="vision-heading-accent">{missionTitleParts[0]}</span>{missionTitleParts.length > 1 ? ` ${missionTitleParts.slice(1).join(' ')}` : ''}
              </h3>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">{t.missionLead}</p>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* Level Up Business Tour */}
      <section className="relative py-24 sm:py-36 overflow-hidden bg-[#0c0c0c] text-white">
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
              <BusinessTourVideoPlayer videoId="VZ6tcyH1RDY" locale={locale} title={t.businessTourTitle} />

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

      {/* 3 profiles */}
      <section className="relative overflow-hidden py-20 sm:py-28 bg-gradient-to-b from-gray-50/60 to-white">
        <FloatingShapes tone="light" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <RevealOnScroll>
            <SectionHeading
              eyebrow={t.profilesEyebrow}
              title={t.profilesTitle}
              subtitle={t.profilesLead}
            />
          </RevealOnScroll>
          <div className="grid gap-6 md:grid-cols-3 items-stretch">
            {t.profiles.map((p, i) => (
              <RevealOnScroll key={p.title} delayMs={i * 90} className="h-full flex flex-col">
                <PremiumSurfaceCard
                  title={p.title}
                  subtitle={p.role}
                  description={p.body}
                  icon={profileIcons[i]}
                />
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* Programs */}
      <section className="relative overflow-hidden bg-white py-20 sm:py-28">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,rgba(15,23,42,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.045)_1px,transparent_1px)] [background-size:42px_42px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(140,26,26,0.05),transparent_55%),radial-gradient(circle_at_85%_80%,rgba(245,184,46,0.06),transparent_55%)]" />
        <div aria-hidden className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-primary/[0.04] blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-accent/[0.05] blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent/25 to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <RevealOnScroll>
            <SectionHeading
              eyebrow={t.programsEyebrow}
              title={t.programsTitle}
              subtitle={t.programsLead}
            />
          </RevealOnScroll>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {t.programs.map((prog, i) => (
              <RevealOnScroll key={prog.title} delayMs={(i % 3) * 70} className="h-full">
                <div className="group relative flex flex-col h-full rounded-2xl border border-gray-100/70 bg-white p-7 sm:p-8 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] hover:shadow-[0_20px_48px_-12px_rgba(140,26,26,0.18)] hover:-translate-y-1.5 hover:border-primary/20 transition-all duration-500 overflow-hidden">
                  {/* gradient accent bar (top) */}
                  <span className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary via-accent to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  {/* corner glow */}
                  <span className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-gradient-to-br from-accent/20 to-primary/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                  {/* watermark index */}
                  <span className="pointer-events-none absolute top-4 right-5 font-display text-5xl font-bold leading-none text-gray-100 group-hover:text-primary/10 transition-colors duration-500 select-none">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {/* accent line */}
                  <span className="block h-[2px] w-8 rounded-full bg-gradient-to-r from-primary to-accent group-hover:w-14 transition-all duration-500" />
                  <h3 className="mt-4 text-lg font-semibold text-brand-dark group-hover:text-primary transition-colors duration-300">
                    {prog.title}
                  </h3>
                  <p className="mt-2 text-sm text-gray-600 leading-relaxed flex-1">{prog.desc}</p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
          <RevealOnScroll className="mt-10 text-center">
            <Link
              href={`${base}/events`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-light transition-colors"
            >
              {t.allEventsLink}
            </Link>
          </RevealOnScroll>
        </div>
      </section>

      {/* Values */}
      <section className="relative py-24 sm:py-36 overflow-hidden bg-[#0f0a0a]">
        {/* Ambient glows */}
        <div className="pointer-events-none absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-primary/20 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-accent/15 blur-[100px]" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          {/* Header */}
          <RevealOnScroll>
            <div className="text-center mb-16 sm:mb-20">
              <span className="inline-block text-xs font-bold uppercase tracking-[0.35em] text-accent mb-5">
                {t.impactEyebrow}
              </span>
              <h2 className="font-display text-4xl sm:text-5xl md:text-6xl font-semibold text-white leading-tight mb-5 text-balance">
                {t.impactTitle}
              </h2>
              <p className="text-white/50 text-lg max-w-2xl mx-auto leading-relaxed">
                {t.impactLead}
              </p>
            </div>
          </RevealOnScroll>

          {/* Value cards — horizontal numbered list */}
          <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-3 rounded-2xl overflow-hidden border border-white/[0.06]">
            {t.values.map((v, i) => (
              <RevealOnScroll key={v.title} delayMs={i * 60}>
                <div className="group relative bg-white/[0.03] hover:bg-white/[0.07] transition-all duration-500 p-8 sm:p-10 flex flex-col gap-4 h-full border border-white/[0.05]">
                  {/* Number */}
                  <span className="font-display text-6xl font-bold leading-none text-white/[0.06] group-hover:text-accent/20 transition-colors duration-500 select-none absolute top-6 right-8">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {/* Accent line */}
                  <span className="block h-[2px] w-10 rounded-full bg-gradient-to-r from-accent to-primary group-hover:w-16 transition-all duration-500" />
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-white leading-snug">
                    {v.title}
                  </h3>
                  <p className="text-white/55 text-sm leading-relaxed group-hover:text-white/75 transition-colors duration-300">
                    {v.desc}
                  </p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="py-20 sm:py-28 bg-gradient-to-br from-white via-orange-50/30 to-white relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 bottom-0 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <RevealOnScroll>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold text-brand-dark text-balance">{t.ctaBandTitle}</h2>
            <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">{t.ctaBandSubtitle}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3 sm:gap-4">
              <Link
                href={`${base}/contact`}
                className="inline-flex min-w-[180px] justify-center items-center rounded-full bg-primary px-7 py-4 text-white font-semibold shadow-lg shadow-primary/20 hover:bg-primary-light hover:shadow-xl hover:shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300"
              >
                {t.ctaJoin}
              </Link>
              <Link
                href={whoWeAreHref(locale)}
                className="inline-flex min-w-[180px] justify-center items-center rounded-full border-2 border-primary bg-white px-6 py-3.5 text-primary font-semibold hover:bg-primary/5 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300"
              >
                {t.ctaMentor}
              </Link>
              <Link
                href={`${base}/contact`}
                className="inline-flex min-w-[180px] justify-center items-center rounded-full bg-brand-dark px-6 py-3.5 text-white font-semibold hover:bg-black hover:scale-[1.02] active:scale-[0.98] transition-all duration-300"
              >
                {t.ctaPartner}
              </Link>
              <Link
                href={`${base}/sponsor-donate`}
                className="inline-flex min-w-[180px] justify-center items-center rounded-full border-2 border-accent bg-accent/10 px-6 py-3.5 text-accent-dark font-semibold hover:bg-accent hover:text-white hover:border-accent transition-all duration-300"
              >
                {t.ctaDonate}
              </Link>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ——— PAST EVENT HIGHLIGHTS GALLERY ——— */}
      {photos.length > 0 && (
        <section className="relative overflow-hidden bg-gradient-to-b from-white via-orange-50/40 to-white py-12 sm:py-16">
          <div className="relative mx-auto mb-5 max-w-6xl px-4 sm:mb-6 sm:px-6">
            <RevealOnScroll>
              <div className="mb-4 flex items-center gap-4 sm:mb-5">
                <span className="h-px flex-1 bg-primary/15" />
                <span className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">
                  {moments.eyebrow}
                </span>
                <span className="h-px flex-1 bg-primary/15" />
              </div>
              <h2 className="text-balance text-center font-display text-3xl font-semibold text-brand-dark sm:text-4xl">
                {moments.title}
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-center text-sm leading-relaxed text-gray-600 sm:text-base">
                {moments.intro}
              </p>
            </RevealOnScroll>
          </div>

          <div className="relative sm:px-6">
            <PhotoStrip
              photos={photos}
              labels={{
                region: moments.region,
                carouselDescription: moments.carouselDescription,
                advanceFrom: moments.advanceFrom,
              }}
            />
          </div>
        </section>
      )}
    </>
  );
}
