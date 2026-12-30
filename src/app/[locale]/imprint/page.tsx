import React from 'react';
import type { Locale } from '@/i18n/config';
import { generateMetadataForPath } from '@/lib/seo';
import { SITE_CONTACT } from '@/config/siteContact';

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return generateMetadataForPath(props.params, '/imprint');
}

const content: Record<Locale, { title: string; organization: string; representativeLabel: string; representative: string; contactLabel: string; emailLabel: string; phoneLabel: string }> = {
  de: {
    title: 'Impressum', organization: 'LEVEL UP IN GERMANY e.V.',
    representativeLabel: 'Vertreten durch den Vorstand', representative: 'Franck Ngami, Vorsitzender',
    contactLabel: 'Kontakt', emailLabel: 'E-Mail', phoneLabel: 'Telefon',
  },
  en: {
    title: 'Imprint', organization: 'LEVEL UP IN GERMANY e.V.',
    representativeLabel: 'Represented by the board', representative: 'Franck Ngami, Chairman',
    contactLabel: 'Contact', emailLabel: 'Email', phoneLabel: 'Phone',
  },
  fr: {
    title: 'Mentions légales', organization: 'LEVEL UP IN GERMANY e.V.',
    representativeLabel: 'Représenté par le bureau', representative: 'Franck Ngami, président',
    contactLabel: 'Contact', emailLabel: 'E-mail', phoneLabel: 'Téléphone',
  },
};

export default async function ImprintPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc: Locale = locale === 'de' || locale === 'fr' ? locale : 'en';
  const t = content[loc];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="mb-8 font-display text-3xl font-bold text-primary sm:text-4xl">{t.title}</h1>
      <section className="space-y-8 text-[#3d352f]">
        <div>
          <h2 className="text-lg font-semibold text-[#1a1a1a]">{t.organization}</h2>
          <p className="mt-2 text-sm text-gray-600">{t.representativeLabel}: {t.representative}</p>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[#1a1a1a]">{t.contactLabel}</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-medium">{t.emailLabel}:</dt>
              <dd><a className="text-primary underline-offset-4 hover:underline" href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a></dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-medium">{t.phoneLabel}:</dt>
              <dd><a className="text-primary underline-offset-4 hover:underline" href={`tel:${SITE_CONTACT.phoneDisplay.replace(/\s/g, '')}`}>{SITE_CONTACT.phoneDisplay}</a></dd>
            </div>
          </dl>
        </div>
      </section>
    </main>
  );
}
