'use client';

import React, { useEffect, useState } from 'react';

type Photo = { src: string; alt?: string };

type Labels = {
  region: string;
  carouselDescription: string;
  advanceFrom: (photo: string) => string;
};

type Props = { photos: Photo[]; labels: Labels };

const ARC = [
  { mobile: 0, desktop: 0, y: 20, scale: 1 },
  { mobile: 31, desktop: 17, y: 8, scale: 0.9 },
  { mobile: 60, desktop: 33, y: -10, scale: 0.78 },
  { mobile: 85, desktop: 48, y: -22, scale: 0.66 },
];

export function PhotoStrip({ photos, labels }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const advance = (direction: number) => {
    setActiveIndex((current) => (current + direction + photos.length) % photos.length);
  };

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener('change', updatePreference);
    return () => mediaQuery.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (isPaused || reducedMotion || photos.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % photos.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, photos.length]);

  return (
    <div
      role="region"
      aria-roledescription={labels.carouselDescription}
      aria-label={labels.region}
      tabIndex={0}
      className="mx-auto max-w-6xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setIsPaused(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          advance(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      <div className="relative mx-auto h-[250px] w-full overflow-hidden sm:h-[340px]">
        {photos.map((photo, index) => {
          let offset = index - activeIndex;
          if (offset > photos.length / 2) offset -= photos.length;
          if (offset < -photos.length / 2) offset += photos.length;
          const distance = Math.abs(offset);
          const visible = distance < ARC.length;
          const slot = ARC[Math.min(distance, ARC.length - 1)];
          const sign = Math.sign(offset);
          const alt = photo.alt || `Level Up in Germany ${index + 1}`;

          return (
            <button
              key={`${photo.src}-${index}`}
              type="button"
              aria-label={labels.advanceFrom(alt)}
              aria-hidden={!visible}
              tabIndex={visible ? 0 : -1}
              onClick={() => advance(1)}
              className="event-orbit-card group absolute overflow-hidden rounded-xl shadow-xl ring-1 ring-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:rounded-2xl"
              style={{
                '--orbit-x-mobile': `${slot.mobile * sign}vw`,
                '--orbit-x-desktop': `${slot.desktop * sign}%`,
                '--orbit-y': `${slot.y}px`,
                '--orbit-scale': slot.scale,
                zIndex: ARC.length - distance,
                opacity: visible ? 1 : 0,
                visibility: visible ? 'visible' : 'hidden',
                pointerEvents: visible ? 'auto' : 'none',
              } as React.CSSProperties}
            >
              <img
                src={photo.src}
                alt={alt}
                className="pointer-events-none h-full w-full object-cover object-[center_32%] transition-transform duration-700 group-hover:scale-[1.04]"
                draggable={false}
                loading={distance > 1 ? 'lazy' : 'eager'}
              />
            </button>
          );
        })}
      </div>

      <style jsx>{`
        .event-orbit-card {
          left: 50%;
          top: 50%;
          width: min(82vw, 360px);
          aspect-ratio: 3 / 2;
          transform: translate3d(calc(-50% + var(--orbit-x-mobile)), calc(-50% + var(--orbit-y)), 0) scale(var(--orbit-scale));
          transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 700ms ease;
        }
        @media (min-width: 640px) {
          .event-orbit-card {
            width: min(34vw, 390px);
            transform: translate3d(calc(-50% + var(--orbit-x-desktop)), calc(-50% + var(--orbit-y)), 0) scale(var(--orbit-scale));
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .event-orbit-card { transition: none; }
          .event-orbit-card img { transition: none; }
        }
      `}</style>
    </div>
  );
}
