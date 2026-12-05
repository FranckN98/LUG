'use client';

import React, { useState } from 'react';

type Photo = { src: string; alt?: string };

type Labels = {
  region: string;
  carouselDescription: string;
  previous: string;
  next: string;
  position: (current: number, total: number) => string;
  advanceFrom: (photo: string) => string;
};

type Props = { photos: Photo[]; labels: Labels };

const ARC = [
  { mobile: 0, desktop: 0, y: 34, scale: 1 },
  { mobile: 26, desktop: 23, y: 8, scale: 0.84 },
  { mobile: 46, desktop: 41, y: -16, scale: 0.68 },
  { mobile: 64, desktop: 57, y: -34, scale: 0.54 },
];

export function PhotoStrip({ photos, labels }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const advance = (direction: number) => {
    setActiveIndex((current) => (current + direction + photos.length) % photos.length);
  };

  return (
    <div
      role="region"
      aria-roledescription={labels.carouselDescription}
      aria-label={labels.region}
      className="mx-auto max-w-6xl"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          advance(event.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      <div className="relative mx-auto h-[330px] w-full overflow-hidden sm:h-[440px]">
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

      <div className="mt-3 flex items-center justify-center gap-5">
        <button
          type="button"
          aria-label={labels.previous}
          onClick={() => advance(-1)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span aria-hidden="true" className="text-2xl leading-none">‹</span>
        </button>
        <span aria-live="polite" className="min-w-16 text-center text-sm tabular-nums text-white/70">
          {labels.position(activeIndex + 1, photos.length)}
        </span>
        <button
          type="button"
          aria-label={labels.next}
          onClick={() => advance(1)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-accent hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span aria-hidden="true" className="text-2xl leading-none">›</span>
        </button>
      </div>

      <style jsx>{`
        .event-orbit-card {
          left: 50%;
          top: 50%;
          width: min(68vw, 270px);
          aspect-ratio: 4 / 3;
          transform: translate3d(calc(-50% + var(--orbit-x-mobile)), calc(-50% + var(--orbit-y)), 0) scale(var(--orbit-scale));
          transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 700ms ease;
        }
        @media (min-width: 640px) {
          .event-orbit-card {
            width: min(32vw, 300px);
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
