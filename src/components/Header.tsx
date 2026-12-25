'use client';

import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { locales, localeNames, type Locale } from '@/i18n/config';
import { isWhoWeArePathname, localeSwitcherHref, whoWeAreHref } from '@/lib/whoWeAreRoutes';
import { localizeSiteHref } from '@/lib/localizeSiteHref';
import { christmasTheme } from '@/config/christmasTheme';

// Même pictogramme que la favicon (icône U / flèche, bandes orange–rouge–noir)
import navLogoImage from '@/assets/lug-mark-nobg.png';

type HeaderSurface = { color: string; dark: boolean };

const LIGHT_HEADER_SURFACE: HeaderSurface = { color: 'rgb(255, 255, 255)', dark: false };

function parseCssColors(value: string): Array<{ r: number; g: number; b: number; a: number }> {
  const colors: Array<{ r: number; g: number; b: number; a: number }> = [];
  const rgbPattern = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+)%?)?\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = rgbPattern.exec(value)) !== null) {
    const alphaValue = match[4] === undefined ? 1 : Number(match[4]) > 1 ? Number(match[4]) / 100 : Number(match[4]);
    colors.push({ r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: alphaValue });
  }
  const hexPattern = /#([\da-f]{3,8})\b/gi;
  while ((match = hexPattern.exec(value)) !== null) {
    const hex = match[1];
    if (hex.length === 3 || hex.length === 4) {
      colors.push({
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
        a: hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1,
      });
    } else if (hex.length === 6 || hex.length === 8) {
      colors.push({
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
      });
    }
  }
  return colors;
}

function estimateSurface(element: Element): HeaderSurface | null {
  let node: Element | null = element;
  const layers: Array<{ r: number; g: number; b: number; a: number }> = [];
  let base = { r: 255, g: 255, b: 255 };
  while (node && node !== document.body) {
    const style = window.getComputedStyle(node);
    const colorLayers = [
      ...parseCssColors(style.backgroundImage),
      ...parseCssColors(style.backgroundColor),
    ].filter((color) => color.a > 0.02);
    if (colorLayers.length) {
      const opacity = colorLayers.reduce((sum, color) => sum + color.a, 0) / colorLayers.length;
      const totalAlpha = colorLayers.reduce((sum, color) => sum + color.a, 0);
      layers.push({
        r: colorLayers.reduce((sum, color) => sum + color.r * color.a, 0) / totalAlpha,
        g: colorLayers.reduce((sum, color) => sum + color.g * color.a, 0) / totalAlpha,
        b: colorLayers.reduce((sum, color) => sum + color.b * color.a, 0) / totalAlpha,
        a: opacity,
      });
    }
    node = node.parentElement;
  }
  const bodyColor = parseCssColors(window.getComputedStyle(document.body).backgroundColor).find((color) => color.a > 0.02);
  if (bodyColor) base = bodyColor;
  for (const layer of layers.reverse()) {
    base = {
      r: layer.r * layer.a + base.r * (1 - layer.a),
      g: layer.g * layer.a + base.g * (1 - layer.a),
      b: layer.b * layer.a + base.b * (1 - layer.a),
    };
  }
  const r = Math.round(base.r);
  const g = Math.round(base.g);
  const b = Math.round(base.b);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return { color: `rgb(${r}, ${g}, ${b})`, dark: luminance < 0.56 };
}

function Logo({ logoUrl, darkSurface }: { logoUrl?: string | null; darkSurface: boolean }) {
  const [error, setError] = useState(false);
  const logoSrc = logoUrl?.trim() || navLogoImage.src;
  const isDefaultLogo = !logoUrl?.trim();

  return (
    <>
      <span className="relative inline-flex items-center justify-center">
        {/* Soft radial glow behind the logo */}
        <span
          className="pointer-events-none absolute inset-0 rounded-full blur-xl opacity-40"
          style={{ background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.85) 0%, transparent 70%)' }}
          aria-hidden
        />
        <img
          src={logoSrc}
          alt="Level Up in Germany"
          className={`relative origin-left scale-[1.11] ${darkSurface && !isDefaultLogo ? 'rounded bg-white p-1' : ''} ${error ? 'hidden' : ''}`}
          style={{ filter: darkSurface && isDefaultLogo ? 'brightness(0) invert(1) drop-shadow(0 1px 5px rgba(0,0,0,.35))' : undefined }}
          width={120}
          height={120}
          fetchPriority="high"
          onError={() => setError(true)}
        />
      </span>
      {error && (
        <span className={`font-bold text-lg sm:text-xl whitespace-nowrap ${darkSurface ? 'text-white' : 'text-primary'}`}>
          Level Up in Germany
        </span>
      )}
    </>
  );
}

const navItems: { href: string; de: string; en: string; fr: string }[] = [
  { href: '', de: 'Start', en: 'Home', fr: 'Accueil' },
  { href: '/events', de: 'Events', en: 'Events', fr: 'Événements' },
  { href: '/who-we-are', de: 'Über uns', en: 'About us', fr: 'À propos' },
  { href: '/partners', de: 'Partner', en: 'Partners', fr: 'Partenaires' },
  { href: '/blog-impact', de: 'Blog & Impact', en: 'Blog & Impact', fr: 'Blog & Impact' },
];

// Header CTA color variants — solid pill buttons over both light navbar and transparent hero.
function headerBtnColorCls(variant: string | null | undefined, darkSurface: boolean): string {
  switch (variant) {
    case 'yellow':
      return 'bg-accent text-white shadow-accent/20 hover:bg-accent-light hover:shadow-accent/25';
    case 'green':
      return 'bg-[#2f5d3a] text-white shadow-[#2f5d3a]/25 hover:bg-[#377045] hover:shadow-[#2f5d3a]/30';
    case 'white':
      return 'bg-white text-[#0f0606] shadow-black/10 hover:bg-white/90';
    case 'black':
      return 'bg-[#0f0606] text-white shadow-black/25 hover:bg-[#1a1010]';
    case 'outline-white':
      return darkSurface
        ? 'bg-transparent text-white border-2 border-white hover:bg-white hover:text-[#0f0606]'
        : 'bg-transparent text-[#0f0606] border-2 border-[#0f0606] hover:bg-[#0f0606] hover:text-white';
    case 'outline-red':
      return darkSurface
        ? 'bg-transparent text-white border-2 border-white hover:bg-white hover:text-[#0f0606]'
        : 'bg-transparent text-primary border-2 border-primary hover:bg-primary hover:text-white';
    case 'red':
    default:
      return 'bg-primary text-white shadow-primary/20 hover:bg-primary-light hover:shadow-primary/25';
  }
}

export function Header({
  locale,
  joinWhatsAppUrl,
  siteConfig,
}: {
  locale: Locale;
  joinWhatsAppUrl: string;
  siteConfig?: {
    headerLogoUrl?: string | null;
    headerJoinLabelFr?: string | null;
    headerJoinLabelDe?: string | null;
    headerJoinLabelEn?: string | null;
    headerJoinLink?: string | null;
    headerJoinOpenInNewTab?: boolean;
    headerJoinColorVariant?: string | null;
    headerSponsorLabelFr?: string | null;
    headerSponsorLabelDe?: string | null;
    headerSponsorLabelEn?: string | null;
    headerSponsorLink?: string | null;
    headerSponsorOpenInNewTab?: boolean;
    headerSponsorColorVariant?: string | null;
    christmasThemeEnabled?: boolean;
  } | null;
}) {
  const [surface, setSurface] = useState<HeaderSurface>(LIGHT_HEADER_SURFACE);
  const [isHeroSurface, setIsHeroSurface] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const isHomePage = pathname === `/${locale}` || pathname === `/${locale}/`;
  const showChristmasAccents = (siteConfig?.christmasThemeEnabled ?? christmasTheme.defaultEnabled) && isHomePage;
  const [menuOpen, setMenuOpen] = useState(false);

  const updateSurface = useCallback(() => {
    const headerHeight = headerRef.current?.getBoundingClientRect().height ?? 88;
    const hero = document.querySelector<HTMLElement>('[data-header-hero][data-header-contrast], [aria-label="Hero carousel"][data-header-contrast]');
    const heroBounds = hero?.getBoundingClientRect();
    if (menuOpen) return;

    // A hero must explicitly state which foreground treatment contrasts with
    // its actual pixels. Do not infer this from scroll direction or route name.
    const heroCoversHeader = Boolean(
      heroBounds && heroBounds.top <= 0 && heroBounds.bottom >= headerHeight && heroBounds.height >= headerHeight,
    );
    if (heroCoversHeader && hero) {
      setIsHeroSurface(true);
      setSurface({ color: 'transparent', dark: hero.dataset.headerContrast === 'light' });
      return;
    }
    setIsHeroSurface(false);

    // Sample behind the middle of the fixed navigation, not beneath it. The
    // previous below-header sample could describe a different section than
    // the one actually visible through a transparent bar.
    const sampleY = Math.max(0, Math.min(window.innerHeight - 1, Math.floor(headerHeight / 2)));
    const surfaces: HeaderSurface[] = [];
    for (const fraction of [0.18, 0.5, 0.82]) {
      const sample = document
        .elementsFromPoint(Math.round(window.innerWidth * fraction), sampleY)
        .find((element) => !headerRef.current?.contains(element));
      if (!sample) continue;
      const estimate = estimateSurface(sample);
      if (estimate) surfaces.push(estimate);
    }
    if (!surfaces.length) return;
    const average = surfaces.reduce(
      (sum, item) => {
        const [r, g, b] = item.color.match(/\d+/g)?.map(Number) ?? [20, 12, 12];
        return { r: sum.r + r, g: sum.g + g, b: sum.b + b, dark: sum.dark + (item.dark ? 1 : 0) };
      },
      { r: 0, g: 0, b: 0, dark: 0 },
    );
    const count = surfaces.length;
    const luminance = (0.2126 * average.r + 0.7152 * average.g + 0.0722 * average.b) / (count * 255);
    setSurface({
      color: `rgb(${Math.round(average.r / count)}, ${Math.round(average.g / count)}, ${Math.round(average.b / count)})`,
      dark: luminance < 0.56,
    });
  }, [menuOpen]);

  useLayoutEffect(() => {
    setSurface(LIGHT_HEADER_SURFACE);
    updateSurface();
  }, [pathname, updateSurface]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateSurface);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [pathname, updateSurface]);

  const transparentHero = isHeroSurface;
  const darkSurface = menuOpen ? false : surface.dark;
  const headerStyle: React.CSSProperties = menuOpen
    ? { backgroundColor: 'rgb(255, 255, 255)' }
    : transparentHero
      ? { backgroundColor: 'transparent' }
      : { backgroundColor: surface.color };

  const base = `/${locale}`;
  const joinTarget = siteConfig?.headerJoinLink?.trim() || '/contact';
  const sponsorTarget = siteConfig?.headerSponsorLink?.trim() || '/sponsor-donate';
  const contactHref = localizeSiteHref(joinTarget, locale);
  const sponsorHref = localizeSiteHref(sponsorTarget, locale);

  const joinLabel =
    locale === 'de'
      ? siteConfig?.headerJoinLabelDe || 'Mitglied werden'
      : locale === 'fr'
        ? siteConfig?.headerJoinLabelFr || 'Rejoindre'
        : siteConfig?.headerJoinLabelEn || 'Join';

  const sponsorLabel =
    locale === 'de'
      ? siteConfig?.headerSponsorLabelDe || 'Sponsor / Spenden'
      : locale === 'fr'
        ? siteConfig?.headerSponsorLabelFr || 'Sponsor / Don'
        : siteConfig?.headerSponsorLabelEn || 'Sponsor / Donate';
  const joinBtnCls = headerBtnColorCls(siteConfig?.headerJoinColorVariant, darkSurface);
  const sponsorBtnCls = headerBtnColorCls(siteConfig?.headerSponsorColorVariant, darkSurface);
  const getLabel = (item: (typeof navItems)[0]) => item[locale];
  return (
    <header
      ref={headerRef}
      data-header-surface={menuOpen ? 'light' : transparentHero ? 'transparent' : surface.dark ? 'dark' : 'light'}
      style={headerStyle}
      className={`fixed top-0 left-0 right-0 z-50 border-b ${
        menuOpen
          ? 'border-gray-200/80 bg-white shadow-[0_1px_0_0_rgba(0,0,0,0.06),0_4px_24px_-4px_rgba(0,0,0,0.08)]'
          : transparentHero
            ? 'border-transparent shadow-none backdrop-blur-none'
            : darkSurface
                    ? 'border-transparent shadow-[0_1px_0_0_rgba(0,0,0,0.08),0_4px_24px_-4px_rgba(0,0,0,0.16)]'
                    : 'border-transparent shadow-[0_1px_0_0_rgba(0,0,0,0.04),0_4px_24px_-4px_rgba(0,0,0,0.08)]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 md:h-[5.5rem]">
          <Link
            href={base}
            className="shrink-0 flex items-center min-h-[56px] h-16 sm:h-20 md:h-[5.5rem] py-1"
            aria-label="Level Up in Germany – Start"
          >
            <Logo logoUrl={siteConfig?.headerLogoUrl} darkSurface={darkSurface} />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const href =
                item.href === '/who-we-are' ? whoWeAreHref(locale) : item.href ? `${base}${item.href}` : base;
              const isActive =
                item.href === '/who-we-are'
                  ? isWhoWeArePathname(pathname)
                  : pathname === href || (item.href ? pathname.startsWith(href) : false);
              return (
                <Link
                  key={item.href || 'home'}
                  href={href}
                  className={`relative text-sm font-medium transition-colors duration-200 py-1 ${
                    isActive
                      ? darkSurface ? 'text-accent' : 'text-primary'
                      : darkSurface
                        ? 'text-white/90 hover:text-white'
                        : 'text-gray-600 hover:text-primary'
                  }`}
                >
                  {getLabel(item)}
                  <span
                    className={`absolute -bottom-0.5 left-0 h-[2px] ${darkSurface ? 'bg-accent' : 'bg-primary'} transition-all duration-300 ${
                      isActive ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </Link>
              );
            })}
            <Link
              href={contactHref}
              target={siteConfig?.headerJoinOpenInNewTab ? '_blank' : undefined}
              rel={siteConfig?.headerJoinOpenInNewTab ? 'noopener noreferrer' : undefined}
              className={`ml-2 px-4 py-2.5 rounded-full text-sm font-semibold shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 ${showChristmasAccents ? 'christmas-snow-cap' : ''} ${joinBtnCls}`}
            >
              {joinLabel}
            </Link>
            <Link
              href={sponsorHref}
              target={siteConfig?.headerSponsorOpenInNewTab ? '_blank' : undefined}
              rel={siteConfig?.headerSponsorOpenInNewTab ? 'noopener noreferrer' : undefined}
              className={`px-4 py-2.5 rounded-full text-sm font-semibold shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 ${showChristmasAccents ? 'christmas-snow-cap' : ''} ${sponsorBtnCls}`}
            >
              {sponsorLabel}
            </Link>
            <LocaleSwitcher currentLocale={locale} pathname={pathname} darkSurface={darkSurface} />
          </nav>

          {/* Mobile menu button */}
          <div className="flex items-center gap-2 md:hidden">
            <LocaleSwitcher currentLocale={locale} pathname={pathname} darkSurface={darkSurface} />
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className={`p-2 rounded-lg ${darkSurface && !menuOpen ? 'text-white hover:bg-white/20' : 'text-gray-700 hover:bg-gray-100'}`}
              aria-label="Menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {menuOpen && (
          <nav className="md:hidden py-4 border-t border-gray-100">
            <ul className="flex flex-col gap-1">
              {navItems.map((item) => {
                const href =
                  item.href === '/who-we-are' ? whoWeAreHref(locale) : item.href ? `${base}${item.href}` : base;
                return (
                  <li key={item.href || 'home'}>
                    <Link
                      href={href}
                      onClick={() => setMenuOpen(false)}
                      className="block py-2 px-3 rounded-lg text-gray-700 hover:bg-gray-100"
                    >
                      {getLabel(item)}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  href={contactHref}
                  target={siteConfig?.headerJoinOpenInNewTab ? '_blank' : undefined}
                  rel={siteConfig?.headerJoinOpenInNewTab ? 'noopener noreferrer' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`block py-2 px-3 rounded-lg font-medium ${showChristmasAccents ? 'christmas-snow-cap' : ''} ${joinBtnCls}`}
                >
                  {joinLabel}
                </Link>
              </li>
              <li>
                <Link
                  href={sponsorHref}
                  target={siteConfig?.headerSponsorOpenInNewTab ? '_blank' : undefined}
                  rel={siteConfig?.headerSponsorOpenInNewTab ? 'noopener noreferrer' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`block py-2 px-3 rounded-lg font-medium ${showChristmasAccents ? 'christmas-snow-cap' : ''} ${sponsorBtnCls}`}
                >
                  {sponsorLabel}
                </Link>
              </li>
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}

function LocaleSwitcher({
  currentLocale,
  pathname,
  darkSurface,
}: {
  currentLocale: Locale;
  pathname: string;
  darkSurface: boolean;
}) {
  const [open, setOpen] = useState(false);
  const persistLocale = (loc: Locale) => {
    // Persist language for future visits (1 year)
    document.cookie = `lug_locale=${loc}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className={`flex items-center gap-1.5 min-w-[4.5rem] px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
          darkSurface
            ? 'border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/15'
            : 'border-gray-200 bg-white/90 text-gray-700 hover:border-primary hover:bg-white'
        }`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Sprache wählen"
      >
        <span>{localeNames[currentLocale].slice(0, 2).toUpperCase()}</span>
        <svg
          className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''} ${darkSurface ? 'text-white/70' : 'text-gray-500'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <ul
          className="absolute right-0 top-full mt-1 min-w-[7rem] py-1 rounded-lg border border-gray-200 bg-white shadow-lg z-50"
          role="listbox"
          onMouseDown={(e) => e.preventDefault()}
        >
          {locales.map((loc) => (
            <li key={loc} role="option" aria-selected={loc === currentLocale}>
              <Link
                href={localeSwitcherHref(pathname, loc)}
                className={`block px-3 py-2 text-sm transition-colors ${
                  loc === currentLocale
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
                onClick={() => {
                  persistLocale(loc);
                  setOpen(false);
                }}
              >
                {localeNames[loc]}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
