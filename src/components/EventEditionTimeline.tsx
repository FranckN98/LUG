'use client';

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Locale } from '@/i18n/config';
import type { EventEdition } from '@/content/events';

type Props = {
  locale: Locale;
  selectedEdition: EventEdition;
  onSelect: (edition: EventEdition) => void;
};

const COPY: Record<Locale, { label: string; first: string; second: string; soon: string }> = {
  en: { label: 'Event editions', first: '1st edition', second: '2nd edition', soon: 'Coming soon' },
  fr: { label: 'Éditions de la conférence', first: '1re édition', second: '2e édition', soon: 'Bientôt disponible' },
  de: { label: 'Veranstaltungsausgaben', first: '1. Ausgabe', second: '2. Ausgabe', soon: 'Demnächst' },
};

const EDITIONS: Array<{ year: EventEdition | '2027'; caption: keyof (typeof COPY)['en']; disabled?: boolean }> = [
  { year: '2025', caption: 'first' },
  { year: '2026', caption: 'second' },
  { year: '2027', caption: 'soon', disabled: true },
];

export function EventEditionTimeline({ locale, selectedEdition, onSelect }: Props) {
  const labels = COPY[locale];
  const enabledRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const timelineRef = useRef<HTMLDivElement>(null);
  const previousSelectedEdition = useRef(selectedEdition);
  const [pulseEdition, setPulseEdition] = useState<EventEdition | null>(null);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline || document.documentElement.dataset.luEditionTimelinePlayed === 'true') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    timeline.classList.add('lu-waiting');
    let observer: IntersectionObserver | null = null;
    let finishTimer: number | undefined;
    let hasPlayed = false;

    const reveal = () => {
      if (hasPlayed) return;
      hasPlayed = true;
      document.documentElement.dataset.luEditionTimelinePlayed = 'true';
      observer?.disconnect();
      timeline.classList.remove('lu-waiting');
      timeline.classList.add('lu-entrance');
      finishTimer = window.setTimeout(() => timeline.classList.remove('lu-entrance'), 2800);
    };

    if (!('IntersectionObserver' in window)) {
      reveal();
    } else {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) reveal();
      }, { threshold: 0.25 });
      observer.observe(timeline);
    }

    return () => {
      observer?.disconnect();
      if (finishTimer !== undefined) window.clearTimeout(finishTimer);
    };
  }, []);

  useEffect(() => {
    if (previousSelectedEdition.current === selectedEdition) return;
    previousSelectedEdition.current = selectedEdition;
    setPulseEdition(selectedEdition);
    const timer = window.setTimeout(() => {
      setPulseEdition((current) => current === selectedEdition ? null : current);
    }, 580);
    return () => window.clearTimeout(timer);
  }, [selectedEdition]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, year: EventEdition) {
    const currentIndex = year === '2025' ? 0 : 1;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % 2;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex + 1) % 2;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextEdition: EventEdition = nextIndex === 0 ? '2025' : '2026';
    enabledRefs.current[nextIndex]?.focus();
    onSelect(nextEdition);
  }

  return (
    <div id="lu-edition-timeline" ref={timelineRef} className="event-edition-timeline" role="tablist" aria-label={labels.label}>
      <svg className="event-edition-timeline__track lu-track" viewBox="0 0 1000 166" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="event-edition-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#b3694c" />
            <stop offset="55%" stopColor="#8e171b" />
            <stop offset="100%" stopColor="#e99a19" />
          </linearGradient>
        </defs>
        <path className="lu-history-base" pathLength="100" d="M 28 126 H 104 Q 133 126 151 110 L 167 104 H 270 Q 300 104 325 98 L 464 84 Q 483 82 500 82" fill="none" stroke="#f6e8df" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path className="lu-history lu-history-glow" pathLength="100" d="M 28 126 H 104 Q 133 126 151 110 L 167 104 H 270 Q 300 104 325 98 L 464 84 Q 483 82 500 82" fill="none" stroke="url(#event-edition-gradient)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path className="lu-future" d="M 500 82 H 610 Q 642 82 665 76 L 805 60 Q 820 58 833 58 H 966" fill="none" stroke="#c7b9b1" strokeWidth="2.5" strokeDasharray="4 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path className="lu-future-arrow" d="M 955 50 L 966 58 L 955 66" fill="none" stroke="#c7b9b1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>

      {EDITIONS.map(({ year, caption, disabled }, index) => {
        const available = !disabled;
        const selected = available && year === selectedEdition;
        const edition = available ? year as EventEdition : null;
        const buttonId = `tab-${year}`;
        return (
          <button
            key={year}
            ref={available ? (element) => { enabledRefs.current[index] = element; } : undefined}
            type="button"
            role="tab"
            id={buttonId}
            data-year={year}
            aria-label={`${year}, ${labels[caption]}`}
            aria-selected={selected}
            aria-controls={available ? `panel-${year}` : undefined}
            aria-disabled={disabled || undefined}
            disabled={disabled}
            tabIndex={selected ? 0 : -1}
            onClick={() => { if (edition) onSelect(edition); }}
            onKeyDown={edition ? (event) => handleKeyDown(event, edition) : undefined}
            className={`event-edition-timeline__step lu-step${pulseEdition === year ? ' lu-selection-pulse' : ''}`}
          >
            <span className="event-edition-timeline__year lu-year">{year}</span>
            <span className="event-edition-timeline__point lu-point" aria-hidden="true" />
            <span className="event-edition-timeline__caption">{labels[caption]}</span>
          </button>
        );
      })}
    </div>
  );
}
