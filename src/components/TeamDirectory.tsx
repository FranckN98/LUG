'use client';

import React, { useMemo, useState } from 'react';
import type { CoreTeamMember } from '@/content/core-team';
import type { Locale } from '@/i18n/config';

type TeamCategory = {
  id: string;
  nameDe: string;
  nameEn: string;
  nameFr: string;
  sortOrder: number;
  memberNames: string[];
};

type Props = {
  members: CoreTeamMember[];
  locale: Locale;
  categories?: TeamCategory[];
};

const FALLBACK_CATEGORIES: Omit<TeamCategory, 'id' | 'sortOrder'>[] = [
  { nameEn: 'Board Management', nameFr: 'Équipe dirigeante', nameDe: 'Leitungsteam', memberNames: ['Franck Ngami', 'Dani Wankeu', 'Vayesma Kamte', 'Valdo Djeumo', 'Ryan Curtis Doumbeu'] },
  { nameEn: 'IT', nameFr: 'Informatique', nameDe: 'IT', memberNames: ['Franck Ngami', 'Ryan Curtis Doumbeu'] },
  { nameEn: 'Event Coordination', nameFr: 'Coordination événementielle', nameDe: 'Eventkoordination', memberNames: ['Nelly Ateba', 'Sonia Nguembou'] },
  { nameEn: 'Marketing', nameFr: 'Marketing', nameDe: 'Marketing', memberNames: ['Dani Wankeu', 'Sharone Binyom', 'Armelle Nechi', 'Valdo Djeumo', 'Tsague Serena Noumedem', 'Florent Ateba'] },
  { nameEn: 'Partnerships', nameFr: 'Partenariats', nameDe: 'Partnerschaften', memberNames: ['Franck Ngami', 'Daniela Tcheinwo'] },
];

function normalizeName(name: string) {
  return name.trim();
}

export function TeamDirectory({ members, locale, categories }: Props) {
  const [activeCategory, setActiveCategory] = useState('all');

  const filters = useMemo(() => {
    if (categories && categories.length > 0) {
      return categories.map((category) => ({
        id: category.id,
        label: locale === 'de' ? category.nameDe : locale === 'fr' ? category.nameFr : category.nameEn,
        memberNames: category.memberNames.map(normalizeName),
      }));
    }
    return FALLBACK_CATEGORIES.map((category, index) => ({
      id: `fallback-${index}`,
      label: locale === 'de' ? category.nameDe : locale === 'fr' ? category.nameFr : category.nameEn,
      memberNames: category.memberNames,
    }));
  }, [categories, locale]);

  const uniqueMembers = useMemo(() => {
    const seen = new Set<string>();
    return members.filter((member) => {
      const name = normalizeName(member.name);
      if (seen.has(name)) return false;
      seen.add(name);
      return true;
    }).map((member) => ({ ...member, name: normalizeName(member.name) }));
  }, [members]);

  const visibleMembers = useMemo(() => {
    if (activeCategory === 'all') return uniqueMembers;
    const category = filters.find((item) => item.id === activeCategory);
    if (!category) return uniqueMembers;
    const names = new Set(category.memberNames);
    return uniqueMembers.filter((member) => names.has(normalizeName(member.name)));
  }, [activeCategory, filters, uniqueMembers]);

  const allLabel = locale === 'de' ? 'Alle' : locale === 'fr' ? 'Tous' : 'All';

  return (
    <div>
      <div className="mb-8 flex flex-wrap justify-center gap-2" aria-label="Team category filter">
        <button type="button" onClick={() => setActiveCategory('all')} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${activeCategory === 'all' ? 'border-accent bg-accent text-white' : 'border-white/15 bg-white/5 text-white/70 hover:border-accent/50 hover:text-white'}`}>
          {allLabel}
        </button>
        {filters.map((category) => (
          <button key={category.id} type="button" onClick={() => setActiveCategory(category.id)} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${activeCategory === category.id ? 'border-accent bg-accent text-white' : 'border-white/15 bg-white/5 text-white/70 hover:border-accent/50 hover:text-white'}`}>
            {category.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {visibleMembers.map((member) => (
          <article key={member.name} className="group relative flex flex-col overflow-hidden rounded-2xl ring-1 ring-white/10 transition-all duration-300 hover:scale-[1.01] hover:ring-accent/50">
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-gray-900">
              <img src={member.image} alt={member.name} className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105" loading="lazy" decoding="async" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute left-0 top-0 h-[3px] w-0 bg-gradient-to-r from-accent to-primary transition-all duration-500 group-hover:w-full" />
              <div className="absolute bottom-0 left-0 right-0 px-3 pb-3 sm:px-4 sm:pb-4">
                <p className="mb-1 text-[10px] font-semibold leading-none uppercase tracking-widest text-accent sm:text-xs">{member.role[locale]}</p>
                <h3 className="font-display text-sm font-bold leading-tight text-white sm:text-[0.95rem]">{member.name}</h3>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
