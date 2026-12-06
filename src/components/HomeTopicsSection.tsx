'use client';

import React, { useState } from 'react';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import type { Locale } from '@/i18n/config';

type Topic = { title: string; statement: string; description: string };

type TopicCopy = {
  eyebrow: string;
  titleParts: [string, string, string, string];
  topics: [Topic, Topic, Topic, Topic, Topic];
};

const topicCopy: Record<Locale, TopicCopy> = {
  fr: {
    eyebrow: 'Pourquoi nos sujets comptent',
    titleParts: ['Des sujets ', 'qui comptent.', 'Des ', 'portes qui s’ouvrent.'],
    topics: [
      {
        title: 'Diversité & représentation',
        statement: 'Se reconnaître pour oser plus grand.',
        description: 'Rendre visibles les parcours de réussite, c’est faire reconnaître des talents et inspirer de nouvelles ambitions.',
      },
      {
        title: 'Inclusion & intégration',
        statement: 'Trouver sa place. Faire entendre sa voix.',
        description: 'Comprendre les codes, créer des liens et accéder aux opportunités pour participer pleinement à la société, sans renoncer à son identité.',
      },
      {
        title: 'Réussite des études à l’étranger',
        statement: 'Partir étudier. Se donner les moyens de réussir.',
        description: 'Partager les bons repères pour comprendre un nouveau système, surmonter les obstacles et préparer son avenir en Allemagne.',
      },
      {
        title: 'Développement de carrière',
        statement: 'Faire reconnaître son talent. Faire évoluer son avenir.',
        description: 'Comprendre le marché du travail, apprendre des autres et développer son réseau pour ouvrir de nouvelles perspectives professionnelles.',
      },
      {
        title: 'Entrepreneuriat',
        statement: 'Oser une idée. Construire un projet.',
        description: 'Transmettre les connaissances et les expériences qui permettent de mieux se préparer, de se lancer et de développer son activité.',
      },
    ],
  },
  en: {
    eyebrow: 'Why these topics matter',
    titleParts: ['Topics ', 'that matter.', 'Doors ', 'that open.'],
    topics: [
      {
        title: 'Diversity & representation',
        statement: 'See yourself. Dare to aim higher.',
        description: 'Making successful journeys visible helps talent be recognised and inspires new ambitions.',
      },
      {
        title: 'Inclusion & integration',
        statement: 'Find your place. Make your voice heard.',
        description: 'Understand the codes, build connections and access opportunities to participate fully in society without giving up your identity.',
      },
      {
        title: 'Success in studies abroad',
        statement: 'Study abroad. Give yourself the tools to succeed.',
        description: 'Share the right guidance to understand a new system, overcome obstacles and prepare for the future in Germany.',
      },
      {
        title: 'Career development',
        statement: 'Make your talent count. Shape your future.',
        description: 'Understand the job market, learn from others and grow your network to open up new professional opportunities.',
      },
      {
        title: 'Entrepreneurship',
        statement: 'Dare to start with an idea. Build a project.',
        description: 'Pass on the knowledge and experience that help people prepare, get started and grow their business.',
      },
    ],
  },
  de: {
    eyebrow: 'Warum diese Themen wichtig sind',
    titleParts: ['Themen, die ', 'zählen.', 'Türen, die ', 'sich öffnen.'],
    topics: [
      {
        title: 'Vielfalt & Repräsentation',
        statement: 'Sich wiedererkennen. Größer denken.',
        description: 'Erfolgsgeschichten sichtbar zu machen bedeutet, Talente anzuerkennen und neue Ambitionen zu inspirieren.',
      },
      {
        title: 'Inklusion & Integration',
        statement: 'Den eigenen Platz finden. Die eigene Stimme erheben.',
        description: 'Codes verstehen, Beziehungen aufbauen und Chancen nutzen, um vollständig an der Gesellschaft teilzuhaben, ohne die eigene Identität aufzugeben.',
      },
      {
        title: 'Erfolgreich im Auslandsstudium',
        statement: 'Im Ausland studieren. Den Erfolg möglich machen.',
        description: 'Die richtige Orientierung geben, um ein neues System zu verstehen, Hindernisse zu überwinden und die Zukunft in Deutschland vorzubereiten.',
      },
      {
        title: 'Berufliche Entwicklung',
        statement: 'Talente anerkennen lassen. Die eigene Zukunft gestalten.',
        description: 'Den Arbeitsmarkt verstehen, von anderen lernen und das eigene Netzwerk ausbauen, um neue berufliche Perspektiven zu eröffnen.',
      },
      {
        title: 'Unternehmertum',
        statement: 'Eine Idee wagen. Ein Projekt aufbauen.',
        description: 'Wissen und Erfahrungen weitergeben, die dabei helfen, sich vorzubereiten, zu starten und das eigene Unternehmen weiterzuentwickeln.',
      },
    ],
  },
};

export function HomeTopicsSection({ locale }: { locale: Locale }) {
  const [openTopic, setOpenTopic] = useState(0);
  const copy = topicCopy[locale];

  return (
    <section aria-labelledby="home-topics-heading" className="relative isolate overflow-hidden bg-[#f2efe8] py-20 text-[#1a1a1a] sm:py-24 lg:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_50%_0%,rgba(233,140,11,0.10),transparent)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <RevealOnScroll className="relative mx-auto max-w-5xl text-center">
          <p className="relative z-10 mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-accent sm:mb-5">
            {copy.eyebrow}
          </p>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-2 -top-12 select-none font-display text-[8rem] font-bold leading-none text-accent/[0.12] sm:-left-4 sm:-top-20 sm:text-[13rem]"
          >
            “
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[8rem] font-bold leading-none text-primary-light/20 sm:-right-4 sm:-top-16 sm:text-[13rem]"
          >
            ”
          </span>
          <h2 id="home-topics-heading" className="relative z-10 text-balance font-display text-4xl font-semibold leading-[1.08] text-[#1a1a1a] sm:text-5xl lg:text-6xl">
            {copy.titleParts[0]}
            <span className="text-accent">{copy.titleParts[1]}</span>
            <br className="hidden sm:block" />
            <span className="sm:hidden"> </span>
            {copy.titleParts[2]}
            <span className="text-accent">{copy.titleParts[3]}</span>
          </h2>
        </RevealOnScroll>

        <div className="mx-auto mt-10 max-w-5xl sm:mt-14">
          {copy.topics.map((topic, index) => {
            const isOpen = openTopic === index;
            const triggerId = `home-topic-trigger-${index}`;
            const panelId = `home-topic-panel-${index}`;

            return (
              <article key={topic.title} className="border-t border-black/15 last:border-b">
                <h3>
                  <button
                    id={triggerId}
                    type="button"
                    aria-controls={panelId}
                    aria-expanded={isOpen}
                    onClick={() => setOpenTopic(isOpen ? -1 : index)}
                    className="group grid min-h-[88px] w-full grid-cols-[2.5rem_minmax(0,1fr)_1.5rem] items-center gap-3 px-1 py-5 text-left transition-colors duration-300 hover:bg-black/[0.035] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent sm:min-h-[104px] sm:grid-cols-[4rem_minmax(0,1fr)_2rem] sm:gap-5 sm:px-3 sm:py-6 motion-reduce:transition-none"
                  >
                    <span className={`font-display text-2xl font-semibold tabular-nums transition-colors duration-300 sm:text-3xl ${isOpen ? 'text-accent' : 'text-[#1a1a1a]/35 group-hover:text-accent/80'}`}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-[0.68rem] font-semibold uppercase leading-snug tracking-[0.12em] transition-colors duration-300 sm:text-xs sm:tracking-[0.2em] ${isOpen ? 'text-accent/90' : 'text-[#51483f]/75 group-hover:text-[#1a1a1a]'}`}>
                        {topic.title}
                      </span>
                      <span className={`mt-1.5 block font-display text-xl font-semibold leading-snug transition-colors duration-300 sm:mt-2 sm:text-2xl lg:text-3xl ${isOpen ? 'text-[#1a1a1a]' : 'text-[#1a1a1a]/85 group-hover:text-primary'}`}>
                        {topic.statement}
                      </span>
                    </span>
                    <svg
                      aria-hidden="true"
                      className={`h-5 w-5 justify-self-end text-accent transition-transform duration-300 sm:h-6 sm:w-6 ${isOpen ? 'rotate-180' : ''} motion-reduce:transition-none`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                >
                  <div className="overflow-hidden">
                    <p className={`max-w-3xl pb-6 pl-[3.25rem] pr-6 text-sm leading-relaxed text-[#51483f] transition-opacity duration-200 sm:pb-7 sm:pl-[5.5rem] sm:text-base lg:text-lg ${isOpen ? 'opacity-100' : 'opacity-0'} motion-reduce:transition-none`}>
                      {topic.description}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
