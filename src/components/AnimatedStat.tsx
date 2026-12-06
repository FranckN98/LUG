'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/i18n/config';
import { StatIcon } from '@/components/StatIcon';

type AnimatedStatProps = {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  complement?: string;
  icon?: string;
  locale: Locale;
  className?: string;
  tone?: 'dark' | 'light';
};

export function AnimatedStat({ value, prefix = '', suffix = '', label, complement, icon, locale, className = '', tone = 'dark' }: AnimatedStatProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [display, setDisplay] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setDisplay(value);
      setDone(true);
      return;
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        obs.disconnect();
        const duration = 2000;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - (1 - t) ** 3;
          setDisplay(Math.round(value * eased));
          if (t < 1) requestAnimationFrame(tick);
          else setDone(true);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [value]);

  const formattedValue = display.toLocaleString(locale === 'fr' ? 'fr-FR' : locale === 'de' ? 'de-DE' : 'en-US');
  const finalValueWidth = value.toLocaleString(locale === 'fr' ? 'fr-FR' : locale === 'de' ? 'de-DE' : 'en-US').length
    + prefix.length
    + suffix.length;
  const isLight = tone === 'light';

  return (
    <div
      ref={ref}
      className={`rounded-2xl border backdrop-blur-sm px-6 py-8 text-center shadow-lg transition-transform duration-300 hover:-translate-y-0.5 ${isLight ? 'border-emerald-900/10 bg-emerald-500/[0.08] shadow-emerald-900/[0.04]' : 'border-white/10 bg-white/5'} ${className}`}
    >
      {icon && <StatIcon name={icon} className="mx-auto mb-1.5 h-6 w-6 text-accent sm:h-7 sm:w-7" />}
      <p className={`text-xl font-bold tracking-tight ${isLight ? 'text-[#1a1a1a]' : 'text-white'} tabular-nums sm:text-2xl xl:text-3xl ${done ? 'stat-pop' : ''}`}>
        <span className="inline-block text-center" style={{ minWidth: `${finalValueWidth}ch` }}>
          {prefix}{formattedValue}{suffix}
        </span>
      </p>
      <p className={`mx-auto mt-1 max-w-[14rem] text-[11px] font-semibold leading-snug sm:text-xs ${isLight ? 'text-[#51483f]' : 'text-white/80'}`}>{label}</p>
      {complement && <p className={`mx-auto mt-0.5 max-w-[14rem] text-[9px] leading-snug sm:text-[10px] ${isLight ? 'text-[#756b60]' : 'text-white/50'}`}>{complement}</p>}
    </div>
  );
}
