import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { LEGACY_LOCALE_PATH_REDIRECTS } from '@/lib/legacyUrlRedirects';

const locales = ['de', 'en', 'fr'] as const;
const defaultLocale = 'en';

type Locale = (typeof locales)[number];

/** Première langue supportée de l'en-tête Accept-Language, ou null. */
function localeFromAcceptLanguage(header: string | null): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = Number.parseFloat(params.find((p) => p.trim().startsWith('q='))?.split('=')[1] ?? '1');
      return { lang: (tag ?? '').trim().toLowerCase().split('-')[0] ?? '', q: Number.isFinite(q) ? q : 0 };
    })
    .filter((x) => x.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { lang } of ranked) {
    if (locales.includes(lang as Locale)) return lang as Locale;
  }
  return null;
}

function legacyLocalePathRedirect(request: NextRequest, pathnameNorm: string): NextResponse | null {
  const m = pathnameNorm.match(/^\/(de|en|fr)(\/[^?#]*)?$/);
  if (!m) return null;
  const loc = m[1] as Locale;
  const sub = (m[2] || '').replace(/\/$/, '') || '';
  const target = LEGACY_LOCALE_PATH_REDIRECTS[sub];
  if (target) {
    return NextResponse.redirect(new URL(`/${loc}${target}`, request.url), 308);
  }
  return null;
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  /* ── Admin routes: hors locale, protégées par cookie ── */
  if (pathname.startsWith('/admin')) {
    // Public admin pages: login, and the invitation link (its token is the credential).
    if (pathname.startsWith('/admin/login') || pathname.startsWith('/admin/invitation/')) return NextResponse.next();
    const session = request.cookies.get('admin_session')?.value;
    if (!session) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  /* ── Ancien jeu concours LemFi (retiré le 14/12/2026) : les anciens liens et QR codes
     (/lemfi-contest, /{langue}/lemfi-contest/…) mènent à l'accueil dans la langue du visiteur
     (langue de l'URL, puis cookie, puis navigateur, puis français). ── */
  const lemfiLegacy = pathname.match(/^\/(?:(de|en|fr)\/)?lemfi-contest(?:\/.*)?$/);
  if (lemfiLegacy) {
    const cookieLoc = request.cookies.get('lug_locale')?.value;
    const target =
      (lemfiLegacy[1] as Locale | undefined) ??
      (cookieLoc && locales.includes(cookieLoc as Locale)
        ? (cookieLoc as Locale)
        : localeFromAcceptLanguage(request.headers.get('accept-language')) ?? 'fr');
    return NextResponse.redirect(new URL(`/${target}`, request.url), 307);
  }
  /**
   * Fichiers sous public/ sont servis à la racine (/events/…, /downloads/…, /hero/…).
   * Ne pas les préfixer par /de|en|fr/ sinon les images renvoient 404.
   */
  const isPublicStatic =
    pathname.startsWith('/events/') ||
    pathname.startsWith('/downloads/') ||
    pathname.startsWith('/hero/') ||
    pathname.startsWith('/fonts/') ||
    pathname.startsWith('/media/') ||
    pathname.startsWith('/pdf/') ||
    /\.(ico|png|jpe?g|gif|webp|svg|avif|pdf|woff2?|ttf|otf|mp4|webm|ogg|mov|m4v)$/i.test(pathname);
  if (isPublicStatic) return NextResponse.next();

  const pathnameNorm = pathname.replace(/\/$/, '') || '/';
  const legacy = legacyLocalePathRedirect(request, pathnameNorm);
  if (legacy) return legacy;

  const cookieLocale = request.cookies.get('lug_locale')?.value;
  const preferredLocale =
    cookieLocale && locales.includes(cookieLocale as Locale) ? cookieLocale : defaultLocale;
  const hasLocale = locales.some((loc) => pathname === `/${loc}` || pathname.startsWith(`/${loc}/`));
  if (hasLocale) {
    // Surface the URL locale to the root layout so <html lang> is correct server-side.
    const m = pathname.match(/^\/(de|en|fr)(?:\/|$)/);
    const urlLocale = (m?.[1] as Locale) ?? defaultLocale;
    const res = NextResponse.next();
    res.headers.set('x-locale', urlLocale);
    // Surface the pathname so layouts can conditionally suppress chrome (header/footer).
    res.headers.set('x-pathname', pathname);
    return res;
  }
  if (pathname === '/' || pathname === '') {
    return NextResponse.redirect(new URL(`/${preferredLocale}`, request.url));
  }
  return NextResponse.redirect(new URL(`/${preferredLocale}`, request.url));
}

export const config = {
  matcher: ['/((?!_next|api|favicon).*)'],
};
