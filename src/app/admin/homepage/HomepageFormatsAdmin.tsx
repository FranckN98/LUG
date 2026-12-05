'use client';

import { useEffect, useState } from 'react';
import { homeFormatsContent } from '@/content/home-formats';
import type { Locale } from '@/i18n/config';
import { MediaPicker } from '@/app/admin/components/MediaPicker';
import { adminNotify } from '@/app/admin/components/AdminToaster';

type SectionValues = { title: string; subtitle: string };
type Sections = Record<Locale, SectionValues>;
type CardValues = {
  slot: number;
  titleDe: string; titleEn: string; titleFr: string;
  subtitleDe: string; subtitleEn: string; subtitleFr: string;
  descriptionDe: string; descriptionEn: string; descriptionFr: string;
  imageUrl: string; focalPointX: number; focalPointY: number;
  altTextDe: string; altTextEn: string; altTextFr: string;
};

const LOCALES: Array<{ key: Locale; label: string }> = [
  { key: 'fr', label: 'Français' }, { key: 'en', label: 'English' }, { key: 'de', label: 'Deutsch' },
];
const SECTION_FIELDS: Array<{ field: keyof SectionValues; label: string }> = [
  { field: 'title', label: 'Titre de la section' }, { field: 'subtitle', label: 'Sous-titre de la section' },
];
const CARD_FIELDS: Array<{ field: keyof CardValues; label: string; rows?: number }> = [
  { field: 'titleFr', label: 'Titre FR' }, { field: 'titleEn', label: 'Titre EN' }, { field: 'titleDe', label: 'Titre DE' },
  { field: 'subtitleFr', label: 'Sous-titre FR', rows: 2 }, { field: 'subtitleEn', label: 'Sous-titre EN', rows: 2 }, { field: 'subtitleDe', label: 'Sous-titre DE', rows: 2 },
  { field: 'descriptionFr', label: 'Description FR', rows: 4 }, { field: 'descriptionEn', label: 'Description EN', rows: 4 }, { field: 'descriptionDe', label: 'Description DE', rows: 4 },
  { field: 'altTextFr', label: 'Texte alternatif FR' }, { field: 'altTextEn', label: 'Texte alternatif EN' }, { field: 'altTextDe', label: 'Texte alternatif DE' },
];
const inputClass = 'w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-sm text-white placeholder-white/25 focus:border-accent/50 focus:outline-none';

function defaults(): { sections: Sections; cards: CardValues[] } {
  const sections = Object.fromEntries(LOCALES.map(({ key }) => {
    const copy = homeFormatsContent[key];
    return [key, { title: copy.title, subtitle: copy.subtitle }];
  })) as Sections;
  const cards = homeFormatsContent.fr.cards.map((card, slot) => {
    const en = homeFormatsContent.en.cards[slot];
    const de = homeFormatsContent.de.cards[slot];
    return {
      slot,
      titleFr: card.title, titleEn: en.title, titleDe: de.title,
      subtitleFr: card.subtitle, subtitleEn: en.subtitle, subtitleDe: de.subtitle,
      descriptionFr: card.description, descriptionEn: en.description, descriptionDe: de.description,
      imageUrl: '', focalPointX: 50, focalPointY: 50,
      altTextFr: '', altTextEn: '', altTextDe: '',
    };
  });
  return { sections, cards };
}

function fromStored(sectionRows: Array<{ locale: string; title: string; subtitle: string }>, cardRows: Array<Record<string, unknown>>) {
  const initial = defaults();
  for (const row of sectionRows) {
    if (row.locale === 'fr' || row.locale === 'en' || row.locale === 'de') {
      initial.sections[row.locale] = { title: row.title, subtitle: row.subtitle };
    }
  }
  for (const row of cardRows) {
    const slot = Number(row.slot);
    if (!initial.cards[slot]) continue;
    initial.cards[slot] = { ...initial.cards[slot], ...row } as CardValues;
  }
  return initial;
}

export default function HomepageFormatsAdmin() {
  const [sections, setSections] = useState<Sections>(() => defaults().sections);
  const [cards, setCards] = useState<CardValues[]>(() => defaults().cards);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/home-formats')
      .then(async (response) => {
        if (!response.ok) throw new Error('Lecture impossible');
        return response.json();
      })
      .then((data: { sections: Array<{ locale: string; title: string; subtitle: string }>; cards: Array<Record<string, unknown>> }) => {
        const stored = fromStored(data.sections ?? [], data.cards ?? []);
        setSections(stored.sections);
        setCards(stored.cards);
      })
      .catch(() => adminNotify.error('Impossible de charger les contenus des formats.'))
      .finally(() => setLoading(false));
  }, []);

  function updateSection(locale: Locale, field: keyof SectionValues, value: string) {
    setSections((current) => ({ ...current, [locale]: { ...current[locale], [field]: value } }));
  }

  function updateCard(slot: number, field: keyof CardValues, value: string | number) {
    setCards((current) => current.map((card) => card.slot === slot ? { ...card, [field]: value } : card));
  }

  async function save() {
    setSaving(true);
    try {
      const response = await fetch('/api/admin/home-formats', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections, cards }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Sauvegarde impossible.');
      }
      adminNotify.success('Les trois formats ont été enregistrés.');
    } catch (error) {
      adminNotify.error(error instanceof Error ? error.message : 'Sauvegarde impossible.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="py-12 text-center text-sm text-white/40">Chargement des formats…</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Trois formats pour passer à l’action</h2>
          <p className="mt-1 text-xs text-white/45">Les contenus et les images sont partagés sur les pages d’accueil FR, EN et DE.</p>
        </div>
        <button type="button" onClick={save} disabled={saving} className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent/90 disabled:opacity-50">
          {saving ? 'Enregistrement…' : 'Enregistrer tous les contenus'}
        </button>
      </div>

      <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
        <h3 className="mb-4 text-sm font-semibold text-accent">Titre et introduction de la section</h3>
        <div className="grid gap-4">
          {SECTION_FIELDS.map(({ field, label }) => (
            <div key={field} className="grid gap-3 md:grid-cols-3">
              {LOCALES.map(({ key, label: localeLabel }) => (
                <label key={key} className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/45">{label} · {localeLabel}</span>
                  {field === 'subtitle' ? (
                    <textarea rows={2} value={sections[key][field]} onChange={(event) => updateSection(key, field, event.target.value)} className={inputClass} />
                  ) : (
                    <input value={sections[key][field]} onChange={(event) => updateSection(key, field, event.target.value)} className={inputClass} />
                  )}
                </label>
              ))}
            </div>
          ))}
        </div>
      </section>

      <div className="space-y-5">
        {cards.map((card) => (
          <section key={card.slot} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">{card.slot + 1}</span>
              <h3 className="text-base font-semibold text-white">Carte {card.slot + 1}</h3>
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
              <div className="space-y-4">
                {CARD_FIELDS.map(({ field, label, rows }) => (
                  <label key={field} className="block">
                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/45">{label}</span>
                    {rows ? (
                      <textarea rows={rows} value={String(card[field] ?? '')} onChange={(event) => updateCard(card.slot, field, event.target.value)} className={inputClass} />
                    ) : (
                      <input value={String(card[field] ?? '')} onChange={(event) => updateCard(card.slot, field, event.target.value)} className={inputClass} />
                    )}
                  </label>
                ))}
              </div>

              <div className="space-y-4">
                <MediaPicker value={card.imageUrl} onChange={(url) => updateCard(card.slot, 'imageUrl', url)} label="Image de la carte" defaultCategory="general" helperText="Laissez vide pour conserver l’emplacement réservé graphique." />
                <div className="rounded-xl border border-white/10 bg-black/10 p-4">
                  <div className="mb-3 flex aspect-[16/10] items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-primary/30 via-[#1a1212] to-accent/10">
                    {card.imageUrl ? (
                      <img src={card.imageUrl} alt="Aperçu du cadrage" className="h-full w-full object-cover" style={{ objectPosition: `${card.focalPointX}% ${card.focalPointY}%` }} />
                    ) : <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/40">Aperçu sans image</span>}
                  </div>
                  <p className="mb-3 text-xs font-semibold text-white/65">Point focal de l’image</p>
                  {([
                    { field: 'focalPointX' as const, label: 'Horizontal' },
                    { field: 'focalPointY' as const, label: 'Vertical' },
                  ]).map(({ field, label }) => (
                    <label key={field} className="mb-3 block last:mb-0">
                      <span className="mb-1 flex justify-between text-[10px] text-white/45"><span>{label}</span><span>{card[field]}%</span></span>
                      <input type="range" min="0" max="100" value={card[field]} onChange={(event) => updateCard(card.slot, field, Number(event.target.value))} className="w-full accent-orange-500" />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={save} disabled={saving} className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent/90 disabled:opacity-50">
          {saving ? 'Enregistrement…' : 'Enregistrer tous les contenus'}
        </button>
      </div>
    </div>
  );
}
