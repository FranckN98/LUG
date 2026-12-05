'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';

type Photo = { src: string; alt?: string };

const SPEED_PX_PER_SEC = 38;

// Widths cycle to create a natural, non-uniform rhythm
const WIDTHS = [230, 310, 250, 360, 270, 320, 210, 290, 340, 240, 300, 260];

export function PhotoStrip({ photos }: { photos: Photo[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPausedRef = useRef(false);
  const rafRef = useRef<number>(0);
  const lastTsRef = useRef<number>(0);
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const dragScrollLeft = useRef(0);
  const touchStartX = useRef(0);
  const touchScrollLeft = useRef(0);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dragging, setDragging] = useState(false);

  // Triple the photos for seamless infinite loop
  const tripled = [...photos, ...photos, ...photos];

  // Init: start at the middle copy so we can scroll in both directions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        el.scrollLeft = el.scrollWidth / 3;
      })
    );
  }, []);

  // RAF auto-scroll loop
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const step = (ts: number) => {
      const oneSet = el.scrollWidth / 3;

      // Seamless loop correction (runs even when paused, for drag recovery)
      if (el.scrollLeft >= oneSet * 2) {
        el.scrollLeft -= oneSet;
      } else if (el.scrollLeft < oneSet * 0.05) {
        el.scrollLeft += oneSet;
      }

      // Auto-advance when not paused
      if (!isPausedRef.current && lastTsRef.current) {
        const dt = Math.min(ts - lastTsRef.current, 100); // cap to avoid jumps on tab refocus
        el.scrollLeft += (SPEED_PX_PER_SEC * dt) / 1000;
      }

      lastTsRef.current = ts;
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const pause = useCallback(() => {
    isPausedRef.current = true;
    if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
  }, []);

  const resume = useCallback((delayMs = 1500) => {
    if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = setTimeout(() => {
      isPausedRef.current = false;
    }, delayMs);
  }, []);

  // Mouse drag
  const onMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    setDragging(true);
    dragStartX.current = e.clientX;
    dragScrollLeft.current = containerRef.current?.scrollLeft ?? 0;
    pause();
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const el = containerRef.current;
    if (!el) return;
    el.scrollLeft = dragScrollLeft.current - (e.clientX - dragStartX.current);
  };

  const onMouseUp = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    setDragging(false);
    resume(1500);
  };

  // Touch swipe
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchScrollLeft.current = containerRef.current?.scrollLeft ?? 0;
    pause();
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollLeft = touchScrollLeft.current - (e.touches[0].clientX - touchStartX.current);
  };

  const onTouchEnd = () => resume(2500);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    isPausedRef.current = mediaQuery.matches;
    const onChange = () => { isPausedRef.current = mediaQuery.matches; };
    mediaQuery.addEventListener('change', onChange);
    return () => mediaQuery.removeEventListener('change', onChange);
  }, []);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Past event photo gallery"
      tabIndex={0}
      className={`flex overflow-x-scroll gap-3 sm:gap-4 select-none outline-none focus-visible:ring-2 focus-visible:ring-accent ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      onMouseEnter={pause}
      onMouseLeave={() => { onMouseUp(); resume(1200); }}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onFocus={pause}
      onBlur={() => resume(1200)}
      onKeyDown={(event) => {
        const el = containerRef.current;
        if (!el) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          el.scrollBy({ left: event.key === 'ArrowLeft' ? -280 : 280, behavior: 'smooth' });
        }
      }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {tripled.map((photo, i) => (
        <div
          key={`${photo.src}-${i}`}
          className="shrink-0 h-48 sm:h-60 md:h-72 rounded-xl sm:rounded-2xl overflow-hidden shadow-xl ring-1 ring-white/10"
          style={{ width: `${WIDTHS[i % WIDTHS.length]}px` }}
          aria-hidden={i >= photos.length || i < photos.length ? undefined : true}
        >
          <img
            src={photo.src}
            alt={photo.alt ?? 'Level Up in Germany'}
            className="h-full w-full object-cover object-[center_32%] pointer-events-none transition-transform duration-700 hover:scale-[1.04]"
            draggable={false}
            loading="lazy"
          />
        </div>
      ))}
    </div>
  );
}
