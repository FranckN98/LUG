import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { SpeakerApplicationForm } from '@/components/SpeakerApplicationForm';
import { buildPageMetadata } from '@/lib/seo';

const COPY = {
  en: {
    eyebrow: 'LEVEL UP IN GERMANY · SPEAKER CALL',
    title: 'Ready to help others level up?',
    intro: 'Your experience can help someone take a decisive next step. Share what you have learned, the lessons from your journey and practical advice to help our community grow their career or business in Germany.',
    themesEyebrow: 'Ways to contribute',
    themesTitle: 'Three ways to make an impact',
    themes: [
      ['Career Development', 'Access to employment, career growth, leadership and skills.'],
      ['Entrepreneurship & Business', 'Starting a business, growing an activity and entrepreneurial lessons.'],
      ['Health Care Excellence', 'Career journeys, perspectives and growth in healthcare professions.'],
    ],
    cta: 'Propose a talk', detail: 'A focused, practical conversation can change what someone believes is possible.',
  },
  fr: {
    eyebrow: 'LEVEL UP IN GERMANY · APPEL À SPEAKERS',
    title: 'Ready to help others level up?',
    intro: 'Votre expérience peut aider quelqu’un à franchir une étape décisive. Partagez vos connaissances, les leçons de votre parcours et des conseils concrets pour aider notre communauté à avancer dans sa carrière ou son projet entrepreneurial en Allemagne.',
    themesEyebrow: 'Les axes d’intervention',
    themesTitle: 'Trois façons de faire la différence',
    themes: [
      ['Career Development', 'Accès à l’emploi, évolution professionnelle, leadership et compétences.'],
      ['Entrepreneurship & Business', 'Création d’entreprise, développement d’activité et expérience entrepreneuriale.'],
      ['Health Care Excellence', 'Parcours, perspectives et évolution de carrière dans les métiers de la santé.'],
    ],
    cta: 'Proposer une intervention', detail: 'Un échange ciblé et concret peut changer ce qu’une personne croit possible.',
  },
  de: {
    eyebrow: 'LEVEL UP IN GERMANY · SPEAKER CALL',
    title: 'Ready to help others level up?',
    intro: 'Deine Erfahrungen können anderen dabei helfen, den nächsten entscheidenden Schritt zu machen. Teile dein Wissen, die Erkenntnisse aus deinem Weg und praktische Tipps für die berufliche oder unternehmerische Entwicklung in Deutschland.',
    themesEyebrow: 'Themenbereiche',
    themesTitle: 'Drei Wege, etwas zu bewegen',
    themes: [
      ['Career Development', 'Berufseinstieg, Karriereentwicklung, Führung und Kompetenzen.'],
      ['Entrepreneurship & Business', 'Unternehmensgründung, Geschäftsentwicklung und unternehmerische Erfahrungen.'],
      ['Health Care Excellence', 'Berufswege, Perspektiven und Karriereentwicklung im Gesundheitswesen.'],
    ],
    cta: 'Vortrag vorschlagen', detail: 'Ein fokussiertes, praxisnahes Gespräch kann verändern, was jemand für möglich hält.',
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
      <section className="mx-auto max-w-7xl px-5 pb-8 pt-10 sm:px-8 sm:pb-10 sm:pt-14 lg:px-12">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[.14em] text-red-800">{t.eyebrow}</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl">{t.title}</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">{t.intro}</p>
          <Link href={`#${formId}`} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#c8102e] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#a70d26] focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2">
            {t.cta}<span aria-hidden>→</span>
          </Link>
        </div>
        <figure className="mt-9 overflow-hidden rounded-xl bg-slate-200 sm:mt-11">
          <div className="relative aspect-[4/3] sm:aspect-[16/7]">
            <Image
              src="/sponsorship/growth-speakers.jpg"
              alt="Des intervenants partagent leur expérience lors d’une table ronde Level Up in Germany"
              fill
              priority
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1200px"
              className="object-cover object-center"
            />
          </div>
        </figure>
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
