import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { SpeakerApplicationForm } from '@/components/SpeakerApplicationForm';
import { buildPageMetadata } from '@/lib/seo';

const COPY = {
  en: {
    title: 'Ready to help others level up?',
    intro: 'Share your experience and help our community grow their career or business in Germany.',
    imageAlt: 'Speakers on a panel at a Level Up in Germany event',
    themesEyebrow: 'Ways to contribute',
    themesTitle: 'Three ways to make an impact',
    themes: [
      ['Career Development', 'Access to employment, career growth, leadership and skills.'],
      ['Entrepreneurship & Business', 'Starting a business, growing an activity and entrepreneurial lessons.'],
      ['Health Care Excellence', 'Career journeys, perspectives and growth in healthcare professions.'],
    ],
    cta: 'Propose a talk',
  },
  fr: {
    title: 'Ready to help others level up?',
    intro: 'Partagez votre expérience et aidez notre communauté à avancer dans sa carrière ou son projet en Allemagne.',
    imageAlt: 'Intervenants lors d’une table ronde Level Up in Germany',
    themesEyebrow: 'Les axes d’intervention',
    themesTitle: 'Trois façons de faire la différence',
    themes: [
      ['Career Development', 'Accès à l’emploi, évolution professionnelle, leadership et compétences.'],
      ['Entrepreneurship & Business', 'Création d’entreprise, développement d’activité et expérience entrepreneuriale.'],
      ['Health Care Excellence', 'Parcours, perspectives et évolution de carrière dans les métiers de la santé.'],
    ],
    cta: 'Proposer une intervention',
  },
  de: {
    title: 'Ready to help others level up?',
    intro: 'Teile deine Erfahrung und hilf unserer Community, beruflich oder unternehmerisch in Deutschland voranzukommen.',
    imageAlt: 'Speaker bei einer Podiumsdiskussion von Level Up in Germany',
    themesEyebrow: 'Themenbereiche',
    themesTitle: 'Drei Wege, etwas zu bewegen',
    themes: [
      ['Career Development', 'Berufseinstieg, Karriereentwicklung, Führung und Kompetenzen.'],
      ['Entrepreneurship & Business', 'Unternehmensgründung, Geschäftsentwicklung und unternehmerische Erfahrungen.'],
      ['Health Care Excellence', 'Berufswege, Perspektiven und Karriereentwicklung im Gesundheitswesen.'],
    ],
    cta: 'Vortrag vorschlagen',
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
  const t = COPY[loc];
  const formId = 'speaker-application';

  return (
    <div className="bg-[#f8f7f5] text-slate-950">
      <section className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_260px]">
          <div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl">{t.title}</h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">{t.intro}</p>
            <Link href={`#${formId}`} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#c8102e] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#a70d26] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2">
              {t.cta}<span aria-hidden>→</span>
            </Link>
          </div>
          <div className="relative hidden aspect-[4/3] overflow-hidden rounded-lg bg-slate-200 md:block">
            <Image src="/sponsorship/growth-speakers.jpg" alt={t.imageAlt} fill sizes="260px" className="object-cover object-center" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs font-semibold uppercase tracking-[.14em] text-red-800">{t.themesEyebrow}</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{t.themesTitle}</h2></div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {t.themes.map(([title, description], index) => (
            <article key={title} className="border-t-2 border-[#c8102e] bg-white p-5 sm:p-6">
              <span className="text-xs font-semibold tabular-nums text-slate-400">0{index + 1}</span>
              <h3 className="mt-3 text-lg font-bold tracking-tight text-slate-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white px-4 py-14 sm:px-8 sm:py-20">
        <SpeakerApplicationForm locale={loc} />
      </section>
    </div>
  );
}
