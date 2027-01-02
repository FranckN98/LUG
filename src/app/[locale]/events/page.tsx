import React from 'react';
import type { Locale } from '@/i18n/config';
import { EventsLanding } from '@/components/EventsLanding';
import { generateMetadataForPath } from '@/lib/seo';

// Always render fresh — Vercel/Next.js shall not cache this route.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return generateMetadataForPath(props.params, '/events');
}

export default async function EventsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams?: Promise<{ edition?: string }> }) {
  const [{ locale }, query] = await Promise.all([params, searchParams ?? Promise.resolve<{ edition?: string }>({})]);
  const loc = (locale === 'de' || locale === 'en' || locale === 'fr' ? locale : 'de') as Locale;
  const initialEdition = query.edition === '2025' ? '2025' : '2026';

  return <EventsLanding locale={loc} initialEdition={initialEdition} />;
}
