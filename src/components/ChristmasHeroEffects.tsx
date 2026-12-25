'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { christmasTheme } from '@/config/christmasTheme';

type SnowStyle = CSSProperties & {
  '--snow-x': string;
  '--snow-top': string;
  '--snow-size': string;
  '--snow-duration': string;
  '--snow-delay': string;
  '--snow-drift': string;
  '--snow-opacity': string;
};

function seeded(index: number, salt: number) {
  let value = Math.imul(index + 1, 0x45d9f3b) ^ Math.imul(salt + 1, 0x27d4eb2d);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function Sprig({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 220 130" fill="none" aria-hidden="true">
      <path d="M8 116C62 101 119 66 206 13" stroke="#9b8960" strokeWidth="1.5" strokeLinecap="round" />
      <g stroke="#52634d" strokeWidth="2.2" strokeLinecap="round">
        <path d="m35 104-17-22m27 16L25 90m38 4L42 68m31 15L47 72m43-8L69 43m32 13L78 49m43-18L105 12m34 14L112 20m45-4-10-13m18 10-7-13" />
        <path d="m56 96 5 23m18-35 9 23m16-39 15 18m10-37 18 15m15-31 16 11" />
      </g>
      <circle cx="146" cy="52" r="3" fill="#d5b77b" opacity=".8" />
      <circle cx="78" cy="82" r="2.4" fill="#d5b77b" opacity=".65" />
    </svg>
  );
}

export function ChristmasHeroEffects() {
  const layerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const flakes = useMemo(() => Array.from({ length: christmasTheme.snowfall.desktopFlakes }, (_, index) => {
    const layer = index % 3;
    return {
      key: index,
      layer,
      style: {
        '--snow-x': `${(seeded(index, 1) * 100).toFixed(2)}%`,
        '--snow-top': `${(seeded(index, 2) * 100).toFixed(2)}%`,
        '--snow-size': `${(layer === 0 ? 1.4 : layer === 1 ? 2.4 : 3.4) + seeded(index, 3) * (layer === 0 ? 1 : 1.8)}px`,
        '--snow-duration': `${(layer === 0 ? 18 : layer === 1 ? 13 : 9) + seeded(index, 4) * 9}s`,
        '--snow-delay': `${-seeded(index, 5) * 24}s`,
        '--snow-drift': `${(seeded(index, 6) - 0.5) * (layer === 0 ? 42 : 72)}px`,
        '--snow-opacity': `${(layer === 0 ? 0.26 : layer === 1 ? 0.42 : 0.62) + seeded(index, 7) * 0.2}`,
      } as SnowStyle,
    };
  }), []);

  useEffect(() => {
    const target = layerRef.current;
    if (!target) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inViewport = false;
    const update = () => setActive(inViewport && !document.hidden && !motionQuery.matches);
    const observer = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting;
      update();
    }, { threshold: 0.01 });
    observer.observe(target);
    document.addEventListener('visibilitychange', update);
    motionQuery.addEventListener('change', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      motionQuery.removeEventListener('change', update);
    };
  }, []);

  return (
    <div ref={layerRef} className="christmas-hero-effects" data-active={active} aria-hidden="true">
      <div className="christmas-warm-glow" />
      <Sprig className="christmas-sprig christmas-sprig-left" />
      <Sprig className="christmas-sprig christmas-sprig-right" />
      {[0, 1, 2].map((layer) => <div key={layer} className={`christmas-snow-layer christmas-snow-layer-${layer}`}>
        {flakes.filter((flake) => flake.layer === layer).map((flake) => <i key={flake.key} className="christmas-snowflake" style={flake.style} />)}
      </div>)}
    </div>
  );
}
