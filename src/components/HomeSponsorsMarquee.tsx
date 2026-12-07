'use client';

import Image from 'next/image';
import type { Locale } from '@/i18n/config';

type Sponsor = {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string | null;
  logoZoom?: number;
};

const COPY: Record<Locale, { eyebrow: string; title: string; regionLabel: string }> = {
  fr: { eyebrow: 'Sponsors 2026', title: 'Ils nous font confiance', regionLabel: 'Sponsors et partenaires de Level Up in Germany 2026' },
  en: { eyebrow: '2026 Sponsors & Partners', title: 'Brought to you by our sponsors & partners', regionLabel: 'Sponsors and partners of Level Up in Germany 2026' },
  de: { eyebrow: 'Sponsoren 2026', title: 'Sie vertrauen uns', regionLabel: 'Sponsoren und Partner von Level Up in Germany 2026' },
};

export function HomeSponsorsMarquee({ sponsors, locale }: { sponsors: Sponsor[]; locale: Locale }) {
  const visibleSponsors = sponsors.filter((sponsor) => sponsor.logoUrl.trim());
  if (!visibleSponsors.length) return null;

  const copy = COPY[locale];

  return (
    <section className="overflow-hidden border-y border-black/[0.06] bg-white py-10 sm:py-12" aria-label={copy.regionLabel}>
      <div className="mx-auto mb-7 max-w-7xl px-4 text-center sm:px-6">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.28em] text-accent">{copy.eyebrow}</p>
        <h2 className="mt-2 font-display text-2xl font-semibold text-brand-dark sm:text-3xl">{copy.title}</h2>
      </div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-white to-transparent sm:w-24" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-white to-transparent sm:w-24" />
        <div className="home-sponsors-marquee flex w-max motion-reduce:transform-none">
          {[0, 1].map((copyIndex) => (
            <div
              key={copyIndex}
              className="flex shrink-0 items-center gap-4 px-2 sm:gap-6 sm:px-3"
              aria-hidden={copyIndex === 1}
            >
              {visibleSponsors.map((sponsor) => {
                const logo = (
                  <span className="flex h-16 w-36 items-center justify-center rounded-xl border border-black/[0.06] bg-white px-4 sm:h-[4.5rem] sm:w-44">
                    <Image
                      src={sponsor.logoUrl}
                      alt={copyIndex === 0 ? sponsor.name : ''}
                      width={176}
                      height={72}
                      unoptimized
                      className="max-h-12 w-auto max-w-full object-contain"
                      style={{ transform: `scale(${sponsor.logoZoom ?? 1})` }}
                    />
                  </span>
                );
                return sponsor.websiteUrl && copyIndex === 0 ? (
                  <a key={`${copyIndex}-${sponsor.id}`} href={sponsor.websiteUrl} target="_blank" rel="noopener noreferrer" aria-label={sponsor.name} className="rounded-xl transition hover:-translate-y-0.5">
                    {logo}
                  </a>
                ) : (
                  <div key={`${copyIndex}-${sponsor.id}`} aria-label={copyIndex === 0 ? sponsor.name : undefined}>
                    {logo}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
