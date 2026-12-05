'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Photo = { src: string; alt?: string };

type Labels = {
  region: string;
  carouselDescription: string;
  photoAlt: (current: number, total: number) => string;
  openImage: (current: number, total: number) => string;
  imagePosition: (current: number, total: number) => string;
  close: string;
  previous: string;
  next: string;
};

type Props = { photos: Photo[]; labels: Labels };

function getPhotoAlt(photo: Photo, current: number, total: number, labels: Labels) {
  const alt = photo.alt?.trim();
  if (alt && !/^Level Up in Germany(?:\s+\d{4})?$/i.test(alt)) return alt;
  return labels.photoAlt(current, total);
}

const PARAMS = {
  spread: 0.92,
  cam: 2.2,
  lift: 0.8,
  itemW: 0.28,
  itemWMobile: 0.58,
  minW: 150,
  maxW: 420,
  ratio: 1.3333,
  pad: 24,
  radius: 3,
  fog: 0.5,
  blur: 0,
  interval: 2600,
  dur: 900,
  mode: 'step',
  dir: 1,
  autoplay: true,
  hoverPause: true,
} as const;

const mod = (value: number, length: number) => ((value % length) + length) % length;
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;

export function PhotoStrip({ photos, labels }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelsRef = useRef(labels);
  const goToRef = useRef<(index: number) => void>(() => undefined);
  const navigateLightboxRef = useRef<(direction: number) => void>(() => undefined);
  const lightboxOpenRef = useRef(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const focusOriginRef = useRef<HTMLElement | null>(null);
  const wasLightboxOpenRef = useRef(false);
  const lightboxIndexRef = useRef<number | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const isLightboxOpen = lightboxIndex !== null;

  labelsRef.current = labels;
  lightboxIndexRef.current = lightboxIndex;
  lightboxOpenRef.current = isLightboxOpen;

  useEffect(() => {
    const rootNode = rootRef.current;
    const stageNode = stageRef.current;
    if (!rootNode || !stageNode || photos.length === 0) return;
    const root: HTMLDivElement = rootNode;
    const stage: HTMLUListElement = stageNode;

    const items = itemRefs.current.slice(0, photos.length).filter((item): item is HTMLLIElement => Boolean(item));
    const buttons = buttonRefs.current.slice(0, photos.length).filter((button): button is HTMLButtonElement => Boolean(button));
    const count = items.length;
    if (!count) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const revealTargets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    const html = document.documentElement;
    const browserWindow = window as Window & { __revealOK?: boolean };

    let sceneWidth = 0;
    let itemWidth = 0;
    let itemHeight = 0;
    let radius = 0;
    let backScale = 0;
    let frontY = 0;
    let slotPx = 100;
    let rotation = 0;
    let from = 0;
    let to = 0;
    let animationStart = 0;
    let animationDuration: number = PARAMS.dur;
    let tweening = false;
    let timer = 0;
    let raf = 0;
    let hovering = false;
    let focused = false;
    let inView = false;
    let drag: { x: number; rotation: number; moved: boolean; lastX: number; lastTime: number; velocity: number; pointerId: number } | null = null;
    let suppressClickUntil = 0;

    const offset = (index: number) => {
      const distance = mod(index - rotation, count);
      return distance > count / 2 ? distance - count : distance;
    };
    const activeIndex = () => mod(Math.round(rotation), count);
    const isRunning = () =>
      PARAMS.autoplay &&
      !reduceMotion.matches &&
      !(PARAMS.hoverPause && hovering) &&
      !focused &&
      inView &&
      !drag &&
      !lightboxOpenRef.current &&
      !document.hidden;

    function render() {
      const angle = (2 * Math.PI) / count;
      const cameraOffset = PARAMS.cam - 1;

      for (let index = 0; index < count; index += 1) {
        const distance = offset(index);
        const phi = distance * angle;
        const scale = cameraOffset / (PARAMS.cam - Math.cos(phi));
        const depth = (1 - scale) / (1 - backScale);
        const x = sceneWidth / 2 + Math.sin(phi) * radius * scale - itemWidth / 2;
        const y = frontY - PARAMS.lift * itemHeight * depth - itemHeight / 2;
        const item = items[index];
        const button = buttons[index];
        if (!item) continue;

        item.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${scale.toFixed(4)})`;
        item.style.zIndex = String(Math.round(scale * 1000));
        item.style.setProperty('--fog', (depth * PARAMS.fog).toFixed(3));
        item.classList.toggle('is-front', Math.abs(distance) < 0.5);
        if (button) button.tabIndex = Math.abs(distance) < 0.5 ? 0 : -1;
      }
    }

    function clearTimer() {
      if (timer) window.clearTimeout(timer);
      timer = 0;
    }

    function schedule() {
      clearTimer();
      if (!isRunning() || tweening || PARAMS.mode !== 'step') return;
      timer = window.setTimeout(() => step(PARAMS.dir), PARAMS.interval);
    }

    function settled() {
      const index = activeIndex();
      const live = root.querySelector<HTMLElement>('[data-c3d-live]');
      if (live) live.textContent = labelsRef.current.imagePosition(index + 1, count);
      schedule();
    }

    function frame(now: number) {
      raf = 0;
      if (!tweening) return;
      const progress = animationDuration ? Math.min(1, (now - animationStart) / animationDuration) : 1;
      rotation = from + (to - from) * easeInOutCubic(progress);
      render();
      if (progress >= 1) {
        tweening = false;
        rotation = to;
        render();
        settled();
        return;
      }
      raf = window.requestAnimationFrame(frame);
    }

    function kick() {
      if (!raf) raf = window.requestAnimationFrame(frame);
    }

    function go(target: number, duration: number = PARAMS.dur) {
      clearTimer();
      if (reduceMotion.matches) {
        tweening = false;
        rotation = target;
        render();
        settled();
        return;
      }
      from = rotation;
      to = target;
      animationStart = performance.now();
      animationDuration = duration;
      tweening = true;
      kick();
    }

    function step(direction: number) {
      go((tweening ? to : Math.round(rotation)) + direction);
    }

    function goTo(index: number) {
      go(Math.round(rotation + offset(index)));
    }

    function measure() {
      sceneWidth = stage.clientWidth;
      if (!sceneWidth) return;
      const fraction = sceneWidth < 640 ? PARAMS.itemWMobile : PARAMS.itemW;
      itemWidth = Math.min(PARAMS.maxW, Math.max(PARAMS.minW, sceneWidth * fraction));
      itemHeight = itemWidth / PARAMS.ratio;
      backScale = (PARAMS.cam - 1) / (PARAMS.cam + 1);
      radius =
        (PARAMS.spread * Math.max(0, sceneWidth - itemWidth) / 2) *
        Math.sqrt(PARAMS.cam * PARAMS.cam - 1) /
        (PARAMS.cam - 1);
      const topSpace = Math.max(itemHeight / 2, PARAMS.lift * itemHeight + (backScale * itemHeight) / 2);
      const sceneHeight = Math.ceil(topSpace + itemHeight / 2 + PARAMS.pad * 2);
      frontY = sceneHeight - PARAMS.pad - itemHeight / 2;
      const angle = (2 * Math.PI) / count;
      slotPx = Math.max(60, radius * Math.sin(angle) * (PARAMS.cam - 1) / (PARAMS.cam - Math.cos(angle)));
      stage.style.height = `${sceneHeight}px`;
      root.style.setProperty('--c3d-radius', `${PARAMS.radius}px`);
      for (const item of items) {
        item.style.width = `${itemWidth}px`;
        item.style.height = `${itemHeight}px`;
      }
      render();
    }

    function down(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary || lightboxOpenRef.current) return;
      drag = {
        x: event.clientX,
        rotation,
        moved: false,
        lastX: event.clientX,
        lastTime: event.timeStamp,
        velocity: 0,
        pointerId: event.pointerId,
      };
      tweening = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      clearTimer();
    }

    function move(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const deltaX = event.clientX - drag.x;
      if (!drag.moved && Math.abs(deltaX) > 6) {
        drag.moved = true;
        try {
          stage.setPointerCapture(event.pointerId);
        } catch {
          // Pointer capture is unavailable in a few embedded browsers.
        }
        root.classList.add('is-drag');
      }
      if (!drag.moved) return;
      event.preventDefault();
      const elapsed = Math.max(1, event.timeStamp - drag.lastTime);
      drag.velocity = 0.8 * ((event.clientX - drag.lastX) / elapsed) + 0.2 * drag.velocity;
      drag.lastX = event.clientX;
      drag.lastTime = event.timeStamp;
      rotation = drag.rotation - deltaX / slotPx;
      render();
    }

    function up(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const releasedDrag = drag;
      drag = null;
      root.classList.remove('is-drag');
      if (releasedDrag.moved) {
        suppressClickUntil = performance.now() + 500;
        const fling = Math.max(-3, Math.min(3, (-releasedDrag.velocity * 260) / slotPx));
        go(Math.round(rotation + fling), PARAMS.dur * 0.8);
      } else if (Math.abs(rotation - Math.round(rotation)) > 0.001) {
        go(Math.round(rotation), 250);
      } else {
        schedule();
      }
    }

    function click(event: MouseEvent) {
      if (performance.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const item = target.closest<HTMLElement>('[data-c3d-item]');
      if (!item) return;
      const index = items.indexOf(item as HTMLLIElement);
      if (index < 0) return;
      if (Math.abs(offset(index)) < 0.5) {
        focusOriginRef.current = buttons[index] ?? null;
        clearTimer();
        setLightboxIndex(index);
      } else {
        goTo(index);
      }
    }

    function keydown(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        step(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
      }
    }

    function pointerEnter(event: PointerEvent) {
      if (event.pointerType === 'mouse') {
        hovering = true;
        clearTimer();
      }
    }

    function pointerLeave(event: PointerEvent) {
      if (event.pointerType === 'mouse') {
        hovering = false;
        schedule();
      }
    }

    function focusIn(event: FocusEvent) {
      if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
        focused = true;
        clearTimer();
      }
    }

    function focusOut(event: FocusEvent) {
      if (!(event.relatedTarget instanceof Node) || !root.contains(event.relatedTarget)) {
        focused = false;
        schedule();
      }
    }

    function visibilityChange() {
      if (document.hidden) clearTimer();
      else schedule();
    }

    function motionPreferenceChange() {
      if (reduceMotion.matches) {
        clearTimer();
        if (tweening) {
          if (raf) window.cancelAnimationFrame(raf);
          raf = 0;
          tweening = false;
          rotation = to;
          render();
          settled();
        }
      } else {
        schedule();
      }
    }

    stage.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    stage.addEventListener('click', click);
    root.addEventListener('keydown', keydown);
    root.addEventListener('pointerenter', pointerEnter);
    root.addEventListener('pointerleave', pointerLeave);
    root.addEventListener('focusin', focusIn);
    root.addEventListener('focusout', focusOut);
    document.addEventListener('visibilitychange', visibilityChange);
    reduceMotion.addEventListener('change', motionPreferenceChange);

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    resizeObserver?.observe(stage);
    if (!resizeObserver) window.addEventListener('resize', measure);

    const intersectionObserver = new IntersectionObserver((entries) => {
      inView = Boolean(entries[0]?.isIntersecting);
      schedule();
    }, { threshold: 0.05 });
    intersectionObserver.observe(root);

    html.classList.add('reveal-ready');
    browserWindow.__revealOK = true;
    let revealObserver: IntersectionObserver | null = null;
    if (reduceMotion.matches || !('IntersectionObserver' in window)) {
      revealTargets.forEach((element) => element.classList.add('is-in'));
    } else {
      revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const element = entry.target as HTMLElement;
          const siblings = Array.from(element.parentElement?.children ?? []).filter((child) => child.hasAttribute('data-reveal'));
          element.style.transitionDelay = `${Math.max(0, siblings.indexOf(element)) * 120}ms`;
          element.classList.add('is-in');
          observer.unobserve(element);
        });
      }, { threshold: 0.15 });
      revealTargets.forEach((element) => revealObserver?.observe(element));
    }

    measure();
    settled();

    goToRef.current = goTo;

    return () => {
      clearTimer();
      if (raf) window.cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      intersectionObserver.disconnect();
      revealObserver?.disconnect();
      stage.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      stage.removeEventListener('click', click);
      root.removeEventListener('keydown', keydown);
      root.removeEventListener('pointerenter', pointerEnter);
      root.removeEventListener('pointerleave', pointerLeave);
      root.removeEventListener('focusin', focusIn);
      root.removeEventListener('focusout', focusOut);
      document.removeEventListener('visibilitychange', visibilityChange);
      reduceMotion.removeEventListener('change', motionPreferenceChange);
      if (!resizeObserver) window.removeEventListener('resize', measure);
      goToRef.current = () => undefined;
    };
  }, [photos]);

  navigateLightboxRef.current = (direction) => {
    const current = lightboxIndexRef.current;
    if (current === null || photos.length < 2) return;
    const next = mod(current + direction, photos.length);
    setLightboxIndex(next);
    goToRef.current(next);
  };

  useEffect(() => {
    if (!isLightboxOpen) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setLightboxIndex(null);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigateLightboxRef.current(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigateLightboxRef.current(1);
      } else if (event.key === 'Tab') {
        const focusable = Array.from(lightboxRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? []);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isLightboxOpen]);

  useEffect(() => {
    if (isLightboxOpen) {
      wasLightboxOpenRef.current = true;
    } else if (wasLightboxOpenRef.current) {
      wasLightboxOpenRef.current = false;
      requestAnimationFrame(() => {
        if (focusOriginRef.current?.isConnected) focusOriginRef.current.focus();
      });
    }
  }, [isLightboxOpen]);

  const lightboxPhoto = lightboxIndex === null ? null : photos[lightboxIndex];

  return (
    <>
      <div
        ref={rootRef}
        className="c3d"
        data-reveal
        tabIndex={0}
        role="region"
        aria-roledescription={labels.carouselDescription}
        aria-label={labels.region}
      >
        <ul ref={stageRef} className="c3d-stage" data-c3d-stage>
          {photos.map((photo, index) => {
            const alt = getPhotoAlt(photo, index + 1, photos.length, labels);
            return (
              <li
                key={`${photo.src}-${index}`}
                ref={(element) => { itemRefs.current[index] = element; }}
                className={`c3d-item${index === 0 ? ' is-front' : ''}`}
                data-c3d-item
              >
                <button
                  ref={(element) => { buttonRefs.current[index] = element; }}
                  type="button"
                  className="c3d-btn"
                  aria-label={labels.openImage(index + 1, photos.length)}
                  tabIndex={index === 0 ? 0 : -1}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src} alt={alt} draggable={false} decoding="async" loading={index < 3 ? 'eager' : 'lazy'} />
                  <span className="c3d-fog" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="visually-hidden" aria-live="polite" aria-atomic="true" data-c3d-live />
      </div>

      {lightboxPhoto && typeof document !== 'undefined' && createPortal(
        <div
          ref={lightboxRef}
          className="peh-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={labels.openImage((lightboxIndex ?? 0) + 1, photos.length)}
          onClick={(event) => {
            if (event.target === event.currentTarget) setLightboxIndex(null);
          }}
        >
          <button
            ref={closeButtonRef}
            type="button"
            className="peh-lightbox-close"
            aria-label={labels.close}
            onClick={() => setLightboxIndex(null)}
          >
            <span aria-hidden="true">×</span>
          </button>
          {photos.length > 1 && (
            <button
              type="button"
              className="peh-lightbox-nav peh-lightbox-prev"
              aria-label={labels.previous}
              onClick={() => navigateLightboxRef.current(-1)}
            >
              <span aria-hidden="true">‹</span>
            </button>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="peh-lightbox-image"
            src={lightboxPhoto.src}
            alt={getPhotoAlt(lightboxPhoto, (lightboxIndex ?? 0) + 1, photos.length, labels)}
          />
          {photos.length > 1 && (
            <button
              type="button"
              className="peh-lightbox-nav peh-lightbox-next"
              aria-label={labels.next}
              onClick={() => navigateLightboxRef.current(1)}
            >
              <span aria-hidden="true">›</span>
            </button>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
