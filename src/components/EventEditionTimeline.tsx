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
const ENABLED_EDITIONS = EDITIONS.filter(({ disabled }) => !disabled).map(({ year }) => year as EventEdition);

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
      const activeRoute = window.matchMedia('(max-width: 550px)').matches ? '.lu-route-mobile' : '.lu-route-desktop';
      const routeSparkMotion = timeline.querySelector(`${activeRoute} animateMotion`) as (SVGElement & { beginElement?: () => void }) | null;
      routeSparkMotion?.beginElement?.();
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
    const currentIndex = ENABLED_EDITIONS.indexOf(year);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % ENABLED_EDITIONS.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + ENABLED_EDITIONS.length) % ENABLED_EDITIONS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = ENABLED_EDITIONS.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextEdition = ENABLED_EDITIONS[nextIndex];
    const editionIndex = EDITIONS.findIndex(({ year: editionYear }) => editionYear === nextEdition);
    enabledRefs.current[editionIndex]?.focus();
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
        <g className="lu-route-desktop">
          <path className="lu-history" pathLength="100" d="M 26 126 C 81 126 124 117 167 104 C 221 88 284 105 359 92 C 409 83 464 82 500 82" fill="none" stroke="#f9eadf" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <path className="lu-history lu-history-glow" pathLength="100" d="M 26 126 C 81 126 124 117 167 104 C 221 88 284 105 359 92 C 409 83 464 82 500 82" fill="none" stroke="url(#event-edition-gradient)" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <circle className="lu-route-spark" r="3.1" fill="#ecaa44">
            <animateMotion begin="indefinite" dur="1.05s" fill="freeze" path="M 26 126 C 81 126 124 117 167 104 C 221 88 284 105 359 92 C 409 83 464 82 500 82" calcMode="spline" keyTimes="0;1" keySplines=".16 1 .3 1" />
          </circle>
          <g className="lu-future">
            <path d="M 500 82 C 611 82 720 72 833 58 C 886 51 934 39 968 24" fill="none" stroke="#c9b8ab" strokeWidth="1.35" strokeDasharray="2.5 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d="M 957 24 L 968 24 L 961 33" fill="none" stroke="#c9b8ab" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </g>
        </g>
        <g className="lu-route-mobile">
          <path className="lu-history" pathLength="100" d="M 26 126 C 81 126 124 126 167 126 C 221 116 284 104 359 99 C 409 96 464 96 500 96" fill="none" stroke="#f9eadf" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <path className="lu-history lu-history-glow" pathLength="100" d="M 26 126 C 81 126 124 126 167 126 C 221 116 284 104 359 99 C 409 96 464 96 500 96" fill="none" stroke="url(#event-edition-gradient)" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <circle className="lu-route-spark" r="3.1" fill="#ecaa44">
            <animateMotion begin="indefinite" dur="1.05s" fill="freeze" path="M 26 126 C 81 126 124 126 167 126 C 221 116 284 104 359 99 C 409 96 464 96 500 96" calcMode="spline" keyTimes="0;1" keySplines=".16 1 .3 1" />
          </circle>
          <g className="lu-future">
            <path d="M 500 96 C 611 96 720 88 833 82 C 886 77 934 64 968 48" fill="none" stroke="#c9b8ab" strokeWidth="1.35" strokeDasharray="2.5 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d="M 957 48 L 968 48 L 961 57" fill="none" stroke="#c9b8ab" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </g>
        </g>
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
            <span className="event-edition-timeline__caption lu-sub">{labels[caption]}</span>
          </button>
        );
      })}
    </div>
  );
}
