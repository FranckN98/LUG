import React from 'react';
import type { Locale } from '@/i18n/config';
import { generateMetadataForPath } from '@/lib/seo';
import { SITE_CONTACT } from '@/config/siteContact';

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  return generateMetadataForPath(props.params, '/imprint');
}

const content: Record<Locale, {
  title: string;
  organization: string;
  legalFormLabel: string;
  legalForm: string;
  registeredOfficeLabel: string;
  registeredOffice: string;
  registerLabel: string;
  register: string;
  representativesLabel: string;
  representatives: string[];
  contactLabel: string;
  emailLabel: string;
  phoneLabel: string;
}> = {
  de: {
    title: 'Impressum', organization: 'LEVEL UP IN GERMANY e.V.',
    legalFormLabel: 'Rechtsform', legalForm: 'Eingetragener Verein (e.V.)',
    registeredOfficeLabel: 'Sitz', registeredOffice: 'Stuttgart',
    registerLabel: 'Vereinsregister', register: 'Amtsgericht Stuttgart, VR 728062',
    representativesLabel: 'Vertretungsberechtigter Vorstand',
    representatives: [
      'Franck Gael Ngami Keutat - Präsident',
      'Ange Daniella Wankeu Keutat - Vizepräsidentin',
      'Ryan Curtis Kamgo Dembeu - Schatzmeister',
    ],
    contactLabel: 'Kontakt', emailLabel: 'E-Mail', phoneLabel: 'Telefon',
  },
  en: {
    title: 'Imprint', organization: 'LEVEL UP IN GERMANY e.V.',
    legalFormLabel: 'Legal form', legalForm: 'Registered association (e.V.)',
    registeredOfficeLabel: 'Registered seat', registeredOffice: 'Stuttgart',
    registerLabel: 'Register of associations', register: 'Stuttgart Local Court, VR 728062',
    representativesLabel: 'Board representatives',
    representatives: [
      'Franck Gael Ngami Keutat - President',
      'Ange Daniella Wankeu Keutat - Vice President',
      'Ryan Curtis Kamgo Dembeu - Treasurer',
    ],
    contactLabel: 'Contact', emailLabel: 'Email', phoneLabel: 'Phone',
  },
  fr: {
    title: 'Mentions légales', organization: 'LEVEL UP IN GERMANY e.V.',
    legalFormLabel: 'Forme juridique', legalForm: 'Association enregistrée (e.V.)',
    registeredOfficeLabel: 'Siège', registeredOffice: 'Stuttgart',
    registerLabel: 'Registre des associations', register: 'Tribunal d’instance de Stuttgart, VR 728062',
    representativesLabel: 'Membres du bureau',
    representatives: [
      'Franck Gael Ngami Keutat - président',
      'Ange Daniella Wankeu Keutat - vice-présidente',
      'Ryan Curtis Kamgo Dembeu - trésorier',
    ],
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
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex flex-wrap gap-x-2"><dt className="font-medium">{t.legalFormLabel}:</dt><dd>{t.legalForm}</dd></div>
            <div className="flex flex-wrap gap-x-2"><dt className="font-medium">{t.registeredOfficeLabel}:</dt><dd>{t.registeredOffice}</dd></div>
            <div className="flex flex-wrap gap-x-2"><dt className="font-medium">{t.registerLabel}:</dt><dd>{t.register}</dd></div>
          </dl>
          <h3 className="mt-5 text-sm font-semibold text-[#1a1a1a]">{t.representativesLabel}</h3>
          <ul className="mt-2 space-y-1 text-sm text-gray-600">
            {t.representatives.map((representative) => <li key={representative}>{representative}</li>)}
          </ul>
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
