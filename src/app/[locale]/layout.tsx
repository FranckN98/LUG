import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { locales, type Locale } from '@/i18n/config';
import { getWhatsAppJoinUrl } from '@/config/whatsapp';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { CookieBanner } from '@/components/CookieBanner';
import { AnalyticsProvider } from '@/components/AnalyticsProvider';
import { EventCommunicationPopupGate } from '@/components/EventCommunicationPopupGate';
import { ScrollToHash } from '@/components/ScrollToHash';
import { JsonLdSite } from '@/components/JsonLdSite';
import { DocumentLang } from '@/components/DocumentLang';
import { TicketBubbleVideo } from '@/components/TicketBubbleVideo';
import { buildLocaleLayoutMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { isWhoWeArePathname } from '@/lib/whoWeAreRoutes';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const validLocale = locales.includes(locale as Locale) ? (locale as Locale) : 'en';
  return buildLocaleLayoutMetadata(validLocale);
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const validLocale = locales.includes(locale as Locale) ? (locale as Locale) : 'en';
  const joinWhatsAppUrl = getWhatsAppJoinUrl(validLocale);
  let siteConfig: {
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
  } | null = null;

  try {
    siteConfig = await prisma.siteConfig.findUnique({ where: { id: 'singleton' } });
  } catch {
    siteConfig = null;
  }

  let isTicketingActive = false;
  try {
    const ticketingConfig = await prisma.ticketingConfig.findUnique({
      where: { id: 'singleton' },
      select: { isNewTicketingActive: true },
    });
    isTicketingActive = Boolean(ticketingConfig?.isNewTicketingActive);
  } catch {
    isTicketingActive = false;
  }

  const h = await headers();
  const pathname = h.get('x-pathname') ?? '';
  const hideFooter = pathname.endsWith('/buy-ticket');
  const fullBleedHero =
    pathname.startsWith(`/${validLocale}/events`) ||
    pathname.startsWith(`/${validLocale}/partners`) ||
    pathname.startsWith(`/${validLocale}/blog-impact`) ||
    isWhoWeArePathname(pathname);

  return (
    <div className="min-h-screen flex flex-col">
      <DocumentLang locale={validLocale} />
      <JsonLdSite locale={validLocale} />
      <ScrollToHash />
      <Header locale={validLocale} joinWhatsAppUrl={joinWhatsAppUrl} siteConfig={siteConfig} />
      <main className={`flex-1 w-full ${fullBleedHero ? '' : 'pt-16 sm:pt-20 md:pt-[5.5rem]'}`}>{children}</main>
      {!hideFooter && <Footer locale={validLocale} joinWhatsAppUrl={joinWhatsAppUrl} />}
      <TicketBubbleVideo ticketingActive={isTicketingActive} />
      <EventCommunicationPopupGate locale={validLocale} />
      <CookieBanner locale={validLocale} />
      <AnalyticsProvider />
    </div>
  );
}
