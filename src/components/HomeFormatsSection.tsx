'use client';

import React from 'react';
import type { HomeFormatsCopy } from '@/content/home-formats';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import type { Locale } from '@/i18n/config';

const PLACEHOLDER_LABEL: Record<Locale, string> = {
  fr: 'Visuel bientôt disponible',
  en: 'Image coming soon',
  de: 'Bild folgt in Kürze',
};

export function HomeFormatsSection({ content, locale }: { content: HomeFormatsCopy; locale: Locale }) {
  return (
    <section
      className="relative flex overflow-hidden py-16 text-white sm:py-20 lg:min-h-[75vh] lg:items-center lg:py-24"
      style={{ background: 'linear-gradient(160deg, #1a0a0a 0%, #2a1010 35%, #1a1a2e 70%, #0f0f1a 100%)' }}
    >
      <div className="pointer-events-none absolute top-0 left-1/4 h-72 w-96 rounded-full bg-accent/8 blur-[80px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-60 w-80 rounded-full bg-primary/15 blur-[70px]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/4 blur-[100px]" />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
        <RevealOnScroll>
          <div className="mx-auto mb-9 max-w-3xl text-center sm:mb-12">
            <span className="mb-3 inline-block text-xs font-semibold uppercase tracking-[0.3em] text-accent">
              Level Up in Germany
            </span>
            <h2 className="font-display text-3xl font-semibold leading-tight text-white text-balance sm:text-4xl md:text-5xl">
              {content.title}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/65 sm:text-base md:text-lg">
              {content.subtitle}
            </p>
          </div>
        </RevealOnScroll>

        <div className="grid items-stretch gap-5 md:grid-cols-3 md:gap-6">
          {content.cards.map((card, index) => (
            <RevealOnScroll key={card.slot} delayMs={index * 90} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] shadow-[0_18px_48px_rgba(0,0,0,0.2)] transition duration-300 hover:-translate-y-1 hover:border-accent/35 hover:bg-white/[0.065] motion-reduce:transform-none motion-reduce:transition-none">
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/10 bg-gradient-to-br from-primary/30 via-[#1a1212] to-accent/10">
                  {card.imageUrl ? (
                    <img
                      src={card.imageUrl}
                      alt={card.altText}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transform-none motion-reduce:transition-none"
                      style={{ objectPosition: `${card.focalPointX}% ${card.focalPointY}%` }}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden px-4 text-center">
                      <div className="absolute h-44 w-44 rounded-full border border-white/10" />
                      <div className="absolute h-32 w-32 rounded-full border border-accent/20" />
                      <div className="absolute h-20 w-20 rounded-full bg-accent/10 blur-2xl" />
                      <span className="relative font-display text-4xl font-semibold tracking-widest text-white/15">{String(index + 1).padStart(2, '0')}</span>
                      <span className="relative mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">{PLACEHOLDER_LABEL[locale]}</span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <span className="mb-3 h-[2px] w-9 rounded-full bg-gradient-to-r from-accent to-primary transition-all duration-300 group-hover:w-14" />
                  <h3 className="font-display text-xl font-semibold leading-snug text-white sm:text-2xl">{card.title}</h3>
                  <p className="mt-2 min-h-[3.25rem] text-sm font-medium leading-relaxed text-accent/90 sm:text-base">{card.subtitle}</p>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-white/65">{card.description}</p>
                </div>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
}
