'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

type EditorialDraft = {
  id: string;
  title?: string;
  subject?: string;
  url: string;
  imageUrl: string | null;
  published?: false;
  status?: 'draft';
};

type GenerationResult = {
  drafts?: { blog?: EditorialDraft; newsletter?: EditorialDraft };
  warnings?: string[];
};

const inputClass = 'mt-2 w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-accent/60 focus:ring-2 focus:ring-accent/20';

export default function EditorialAssistant() {
  const [topic, setTopic] = useState('');
  const [context, setContext] = useState('');
  const [category, setCategory] = useState('');
  const [visualNotes, setVisualNotes] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<GenerationResult | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGenerating(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/admin/editorial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, context, category, visualNotes, ctaUrl }),
      });
      const payload = await response.json() as GenerationResult & { error?: string };
      if (!response.ok && response.status !== 207) throw new Error(payload.error || 'La génération a échoué.');
      setResult(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'La génération a échoué.');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-7">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-accent/80">Production éditoriale</p>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Assistant éditorial</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/55">
          Donnez un axe : l’assistant prépare un article et une campagne newsletter en français, anglais et allemand, avec un visuel distinct pour chacun. Les deux contenus sont enregistrés en brouillon pour relecture.
        </p>
      </header>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[
          ['01', 'Rédaction', 'Deux propositions multilingues'],
          ['02', 'Visuels', 'Deux images ajoutées à la médiathèque'],
          ['03', 'Validation', 'Aucune publication ni aucun envoi automatique'],
        ].map(([number, title, description]) => (
          <div key={number} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <span className="text-xs font-bold tracking-widest text-accent">{number}</span>
            <h2 className="mt-2 text-sm font-semibold text-white">{title}</h2>
            <p className="mt-1 text-xs leading-5 text-white/45">{description}</p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
        <label className="block text-sm font-medium text-white/85">
          Axe éditorial <span className="text-red-300">*</span>
          <input required maxLength={300} value={topic} onChange={(event) => setTopic(event.target.value)} className={inputClass} placeholder="Ex. : accompagner les nouveaux arrivants vers leur premier emploi en Allemagne" />
        </label>

        <label className="block text-sm font-medium text-white/85">
          Faits vérifiés, notes et liens sources <span className="font-normal text-white/35">(facultatif, recommandé)</span>
          <textarea maxLength={12_000} rows={6} value={context} onChange={(event) => setContext(event.target.value)} className={`${inputClass} resize-y`} placeholder="Ajoutez les informations vérifiées, dates et URL à respecter. L’assistant ne recherche pas l’actualité sur le Web." />
          <span className="mt-1 block text-right text-[11px] text-white/30">{context.length}/12 000</span>
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-white/85">
            Catégorie Blog <span className="font-normal text-white/35">(facultatif)</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
              <option value="">Laisser l’assistant choisir</option>
              {['Événements', 'Carrière', 'Études', 'Entrepreneuriat', 'Intégration', 'Impact'].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-white/85">
            Lien du bouton newsletter <span className="font-normal text-white/35">(facultatif)</span>
            <input maxLength={2_000} type="text" value={ctaUrl} onChange={(event) => setCtaUrl(event.target.value)} className={inputClass} placeholder="https://… ou /ebook.pdf" />
          </label>
        </div>

        <label className="block text-sm font-medium text-white/85">
          Direction visuelle <span className="font-normal text-white/35">(facultatif)</span>
          <textarea maxLength={1_000} rows={3} value={visualNotes} onChange={(event) => setVisualNotes(event.target.value)} className={`${inputClass} resize-y`} placeholder="Ambiance, couleurs, composition ou éléments à éviter…" />
        </label>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-xs leading-5 text-white/40">Cette action consomme l’API de rédaction et génère deux images. Aucun email d’abonné n’est transmis au modèle.</p>
          <button type="submit" disabled={generating || !topic.trim()} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(140,26,26,0.3)] transition hover:bg-[#a82020] disabled:cursor-not-allowed disabled:opacity-50">
            {generating ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> Génération en cours…</> : 'Générer les propositions'}
          </button>
        </div>
      </form>

      {error && <div role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">{error}</div>}

      {result && <section aria-live="polite" className="mt-7 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-300/80">Génération terminée</p>
          <h2 className="mt-1 text-xl font-bold text-white">Propositions enregistrées en brouillon</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {result.drafts?.blog && <DraftCard kind="Article Blog" title={result.drafts.blog.title || 'Article sans titre'} draft={result.drafts.blog} />}
          {result.drafts?.newsletter && <DraftCard kind="Campagne Newsletter" title={result.drafts.newsletter.subject || 'Campagne sans objet'} draft={result.drafts.newsletter} />}
        </div>
        {!!result.warnings?.length && <div className="rounded-xl border border-amber-300/20 bg-amber-300/10 p-4">
          <h3 className="text-sm font-semibold text-amber-100">À vérifier</h3>
          <ul className="mt-2 list-inside list-disc space-y-1 text-xs leading-5 text-amber-100/80">{result.warnings.map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}</ul>
        </div>}
      </section>}
    </main>
  );
}

function DraftCard({ kind, title, draft }: { kind: string; title: string; draft: EditorialDraft }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
      {draft.imageUrl ? <div className="relative h-48 w-full"><Image unoptimized fill src={draft.imageUrl} alt="Visuel généré à relire" className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" /></div> : <div className="flex h-32 items-center justify-center bg-white/[0.03] text-xs text-white/35">Visuel non disponible</div>}
      <div className="p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent/80">{kind} · Brouillon</p>
        <h3 className="mt-2 line-clamp-2 text-base font-semibold text-white">{title}</h3>
        <p className="mt-2 text-xs text-white/45">{draft.imageUrl ? 'Visuel ajouté à la médiathèque et associé au brouillon.' : 'Le brouillon a été créé sans image ; consultez les avertissements.'}</p>
        <Link href={draft.url} className="mt-4 inline-flex rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/85 transition hover:border-accent/60 hover:bg-white/5">Ouvrir pour relire →</Link>
      </div>
    </article>
  );
}
