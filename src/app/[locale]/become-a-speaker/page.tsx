import Image from 'next/image';
import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { SpeakerApplicationForm } from '@/components/SpeakerApplicationForm';
import { buildPageMetadata } from '@/lib/seo';

const COPY = {
  en: {
    title: 'Ready to help others level up?',
    intro: 'Share your experience and help our community grow their career or business in Germany.',
  },
  fr: {
    title: 'Ready to help others level up?',
    intro: 'Partagez votre expérience et aidez notre communauté à avancer dans sa carrière ou son projet en Allemagne.',
  },
  de: {
    title: 'Ready to help others level up?',
    intro: 'Teile deine Erfahrung und hilf unserer Community, beruflich oder unternehmerisch in Deutschland voranzukommen.',
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const loc = (locale === 'de' || locale === 'fr' ? locale : 'en') as Locale;
  const t = COPY[loc];
  return buildPageMetadata(loc, '/become-a-speaker', {
    title: `${t.title} | Level Up in Germany`,
    description: t.intro,
    image: '/hero/hero1.JPG',
    imageAlt: 'Level Up in Germany community',
  });
}

export default async function BecomeASpeakerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = (locale === 'de' || locale === 'fr' ? locale : 'en') as Locale;

  return (
    <div className="relative isolate min-h-screen overflow-hidden">
      <Image src="/sponsorship/growth-speakers.jpg" alt="" fill priority sizes="100vw" className="-z-20 scale-105 object-cover blur-sm" />
      <div className="absolute inset-0 -z-10 bg-brand-dark/60" />
      {/* Header stays transparent only until the form card slides under it. */}
      <div data-header-hero data-header-contrast="light" aria-hidden className="absolute inset-x-0 top-0 h-16 sm:h-20 md:h-[5.5rem]" />
      <section className="px-4 pb-12 pt-20 sm:px-8 sm:pb-16 sm:pt-24 md:pt-[6.5rem]">
        <SpeakerApplicationForm locale={loc} />
      </section>
    </div>
  );
}
