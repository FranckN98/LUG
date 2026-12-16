import Link from 'next/link';
import type { Metadata } from 'next';
import type { Locale } from '@/i18n/config';
import { SpeakerApplicationForm } from '@/components/SpeakerApplicationForm';
import { buildPageMetadata } from '@/lib/seo';

const COPY = {
  en: {
    eyebrow: 'LEVEL UP IN GERMANY · SPEAKER CALL',
    title: 'Ready to help others level up?',
    intro: 'Your experience can help someone take a decisive next step. Share what you have learned, the lessons from your journey and practical advice to help our community grow their career or business in Germany.',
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
      <section className="relative isolate overflow-hidden bg-[#101411] text-white">
        <div className="absolute inset-0 -z-20 bg-[url('/hero/hero1.JPG')] bg-cover bg-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#06120c]/95 via-[#07150d]/85 to-[#101010]/55" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/40 via-transparent to-black/20" />
        <div className="mx-auto grid min-h-[520px] max-w-7xl items-center gap-10 px-5 pb-16 pt-28 sm:px-8 sm:pb-20 lg:grid-cols-[1.05fr_.95fr] lg:px-12">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-black/25 px-4 py-2 text-[10px] font-bold uppercase tracking-[.2em] text-amber-200 sm:text-xs">
              <span className="h-2 w-2 rounded-full bg-amber-300" />{t.eyebrow}
            </p>
            <h1 className="mt-7 max-w-3xl text-4xl font-black leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">{t.title.split('level up?')[0]}<span className="text-amber-400">level up?</span></h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">{t.intro}</p>
            <Link href={`#${formId}`} className="mt-8 inline-flex items-center justify-center gap-3 rounded-xl bg-[#c8102e] px-6 py-4 text-sm font-bold text-white shadow-xl shadow-black/25 transition hover:bg-[#a70d26] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:text-base">
              {t.cta}<span aria-hidden>→</span>
            </Link>
          </div>
          <div className="hidden lg:block">
            <div className="ml-auto max-w-md rounded-3xl border border-white/15 bg-black/35 p-7 shadow-2xl backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-2xl font-black text-slate-950">U</span>
                <div><p className="text-sm font-bold tracking-wide">LEVEL UP IN GERMANY</p><p className="mt-1 text-xs text-white/55">Career · Business · Community</p></div>
              </div>
              <div className="my-7 h-px bg-white/15" />
              <p className="text-2xl font-bold leading-snug">“Your next chapter might be the roadmap someone else needs.”</p>
              <p className="mt-5 text-xs font-semibold uppercase tracking-[.16em] text-amber-300">{t.detail}</p>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-red-700 via-amber-400 to-emerald-600" />
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-red-800">Your expertise matters</p><h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{t.themesTitle}</h2></div>
          <p className="max-w-md text-sm leading-6 text-slate-500">{t.detail}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {t.themes.map(([title, description], index) => (
            <article key={title} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg sm:p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950 text-sm font-black text-amber-300">0{index + 1}</span>
              <h3 className="mt-5 text-lg font-extrabold tracking-tight text-slate-950">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              <div className="mt-5 h-1 w-12 rounded-full bg-gradient-to-r from-red-700 to-amber-400 transition-all group-hover:w-20" />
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
