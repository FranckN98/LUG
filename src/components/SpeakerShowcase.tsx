'use client';

import { useState } from 'react';
import type { Locale } from '@/i18n/config';
import type { ModeratorProfile, SpeakerProfile } from '@/content/speaker-roster';

const COPY: Record<Locale, { eyebrow: string; title: string; showAll: string; showLess: string; moderatorsTitle: string; portraitFallback: string }> = {
  fr: {
    eyebrow: 'SPEAKERS',
    title: 'Des parcours qui ouvrent des perspectives',
    showAll: 'Voir tous les intervenants',
    showLess: 'Réduire la liste',
    moderatorsTitle: 'Pour guider les échanges',
    portraitFallback: 'Portrait à venir',
  },
  en: {
    eyebrow: 'SPEAKERS',
    title: 'Journeys that open new perspectives',
    showAll: 'See all speakers',
    showLess: 'Show fewer speakers',
    moderatorsTitle: 'Guiding the conversations',
    portraitFallback: 'Portrait coming soon',
  },
  de: {
    eyebrow: 'SPEAKER',
    title: 'Lebenswege, die neue Perspektiven eröffnen',
    showAll: 'Alle Speaker ansehen',
    showLess: 'Weniger Speaker anzeigen',
    moderatorsTitle: 'Für den Austausch',
    portraitFallback: 'Porträt folgt',
  },
};

function Portrait({ person, locale, compact = false, compactPortraits = false }: { person: SpeakerProfile; locale: Locale; compact?: boolean; compactPortraits?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-[#ebe6dd] ${compact ? 'h-full w-full' : compactPortraits ? 'aspect-[25/16]' : 'aspect-[5/4]'}`}>
      {person.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={person.image}
          alt={person.name}
          className={`h-full w-full ${compact ? 'object-contain' : 'object-cover'}`}
          style={{ objectPosition: `${person.photoPositionX}% ${person.photoPositionY}%` }}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/10 via-[#f2efe8] to-accent/10" aria-label={locale === 'fr' ? `Portrait de ${person.name} indisponible` : `${person.name} portrait unavailable`}>
          <span className="font-display text-4xl font-semibold text-primary/45" aria-hidden="true">
            {person.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
          </span>
        </div>
      )}
    </div>
  );
}

export function SpeakerShowcase({
  locale,
  speakers,
  moderators,
  id,
  compactPortraits = false,
}: {
  locale: Locale;
  speakers: SpeakerProfile[];
  moderators: ModeratorProfile[];
  id?: string;
  compactPortraits?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const t = COPY[locale];
  const visibleSpeakers = expanded ? speakers : speakers.slice(0, 8);

  if (!speakers.length && !moderators.length) return null;

  return (
    <section id={id} aria-labelledby={`${id ?? 'speakers'}-heading`} className="space-y-8">
      {speakers.length > 0 && (
        <div>
          <header className="mb-5 text-center sm:mb-7">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.28em] text-accent">{t.eyebrow}</p>
            <h2 id={`${id ?? 'speakers'}-heading`} className="mx-auto mt-2 max-w-3xl font-display text-2xl font-semibold leading-tight text-brand-dark text-balance sm:text-3xl lg:text-4xl">
              {t.title}
            </h2>
          </header>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
            {visibleSpeakers.map((person) => (
              <article key={person.name} className="group overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
                <Portrait person={person} locale={locale} compactPortraits={compactPortraits} />
                <div className="min-h-[6.5rem] p-2 sm:min-h-[7.1rem] sm:p-3.5">
                  <h3 className="font-display text-[0.7rem] font-semibold leading-tight text-brand-dark min-[420px]:text-xs sm:text-lg">{person.name}</h3>
                  <p className="mt-1 line-clamp-2 text-[0.58rem] leading-snug text-[#51483f] min-[420px]:text-[0.65rem] sm:text-xs">
                    {person.role}{person.company && <> · <strong className="font-bold text-[#c62828]">{person.company}</strong></>}
                  </p>
                  {person.complement && <p className="mt-1 line-clamp-2 text-[0.56rem] leading-snug text-[#756b60] min-[420px]:text-[0.62rem] sm:text-[0.72rem]">{person.complement}</p>}
                </div>
              </article>
            ))}
          </div>
          {speakers.length > 8 && (
            <div className="mt-5 text-center">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded((value) => !value)}
                className="rounded-full border border-primary/20 bg-white/70 px-4 py-2 text-xs font-semibold text-primary transition hover:border-primary/40 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {expanded ? t.showLess : t.showAll}
              </button>
            </div>
          )}
        </div>
      )}

      {moderators.length > 0 && (
        <div>
          <h3 className="mb-3 text-center font-display text-lg font-semibold text-brand-dark sm:text-xl">{t.moderatorsTitle}</h3>
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-3 min-[420px]:grid-cols-3 sm:gap-4">
            {moderators.map((person) => (
              <article key={person.name} className="flex min-w-0 items-center gap-3 rounded-xl border border-black/[0.07] bg-white/75 p-2.5 shadow-sm transition hover:border-primary/20 hover:bg-white">
                <div className={`shrink-0 overflow-hidden rounded-lg bg-[#ebe6dd] ${compactPortraits ? 'h-11 w-11 sm:h-[3.2rem] sm:w-[3.2rem]' : 'h-14 w-14 sm:h-16 sm:w-16'}`}>
                  <Portrait person={person} locale={locale} compact />
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-sm font-semibold leading-tight text-brand-dark sm:text-base">{person.name}</h4>
                  <p className="mt-1 text-[0.68rem] leading-snug text-[#51483f]">{person.role} · <strong className="font-semibold text-primary">{person.track}</strong></p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
