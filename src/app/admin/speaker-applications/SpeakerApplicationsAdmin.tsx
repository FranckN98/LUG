'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

const STATUS_OPTIONS = [
  { value: 'received', label: 'Reçue', style: 'bg-blue-50 text-blue-800 ring-blue-200' },
  { value: 'reviewing', label: 'En cours d’étude', style: 'bg-amber-50 text-amber-800 ring-amber-200' },
  { value: 'contact', label: 'À contacter', style: 'bg-violet-50 text-violet-800 ring-violet-200' },
  { value: 'selected', label: 'Retenue', style: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  { value: 'rejected', label: 'Non retenue', style: 'bg-slate-100 text-slate-600 ring-slate-200' },
] as const;

const THEMES: Record<string, string> = {
  career: 'Career Development',
  entrepreneurship: 'Entrepreneurship & Business',
  healthcare: 'Health Care Excellence',
};

type Application = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  organization: string | null;
  theme: string;
  talkTitle: string;
  talkSummary: string;
  languages: string[];
  linkedinUrl: string | null;
  cvUrl: string | null;
  relatedContentUrl: string | null;
  privacyAcknowledged: boolean;
  newsletterOptIn: boolean;
  locale: string;
  status: string;
  internalNotes: string | null;
  createdAt: string;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export default function SpeakerApplicationsAdmin() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [themeFilter, setThemeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortDirection, setSortDirection] = useState<'desc' | 'asc'>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/speaker-applications', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Impossible de charger les candidatures.');
      setApplications(data);
      setNotesDraft(Object.fromEntries(data.map((application: Application) => [application.id, application.internalNotes ?? ''])));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadApplications(); }, [loadApplications]);

  const visibleApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('fr');
    return [...applications]
      .filter((application) => {
        const name = `${application.firstName} ${application.lastName}`.toLocaleLowerCase('fr');
        const searchMatch = !normalizedQuery || name.includes(normalizedQuery) || application.email.toLocaleLowerCase().includes(normalizedQuery);
        return searchMatch && (themeFilter === 'all' || application.theme === themeFilter)
          && (statusFilter === 'all' || application.status === statusFilter);
      })
      .sort((a, b) => sortDirection === 'desc'
        ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [applications, query, themeFilter, statusFilter, sortDirection]);

  async function updateApplication(id: string, patch: { status?: string; internalNotes?: string }) {
    setSavingId(id);
    setNotice('');
    try {
      const response = await fetch(`/api/admin/speaker-applications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'La modification n’a pas été enregistrée.');
      setApplications((current) => current.map((item) => item.id === id ? data : item));
      if (patch.internalNotes !== undefined) setNotesDraft((current) => ({ ...current, [id]: patch.internalNotes ?? '' }));
      setNotice('Modifications enregistrées.');
    } catch (updateError) {
      setNotice(updateError instanceof Error ? updateError.message : 'Erreur lors de l’enregistrement.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f7f6] px-4 py-8 text-slate-900 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-red-800">Événements · Talents</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Candidatures Speakers</h1>
            <p className="mt-2 text-sm text-slate-500">Consultez les propositions, échangez avec les candidats et suivez leur avancement.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Candidatures affichées</p>
            <p className="mt-1 text-2xl font-black tabular-nums">{visibleApplications.length}<span className="ml-1 text-sm font-medium text-slate-400">/ {applications.length}</span></p>
          </div>
        </header>

        <section className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(220px,1fr)_220px_220px_auto] md:items-end">
          <label className="block text-xs font-bold text-slate-600">Rechercher par nom ou e-mail
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Prénom, nom, adresse e-mail…" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-red-700" />
          </label>
          <label className="block text-xs font-bold text-slate-600">Thème
            <select value={themeFilter} onChange={(event) => setThemeFilter(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-900">
              <option value="all">Tous les thèmes</option>{Object.entries(THEMES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="block text-xs font-bold text-slate-600">Statut
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-900">
              <option value="all">Tous les statuts</option>{STATUS_OPTIONS.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </label>
          <button type="button" onClick={() => setSortDirection((current) => current === 'desc' ? 'asc' : 'desc')} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            Date {sortDirection === 'desc' ? '↓ Récentes' : '↑ Anciennes'}
          </button>
        </section>

        {notice && <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

        {loading ? <div className="py-16 text-center text-sm text-slate-500">Chargement des candidatures…</div>
          : visibleApplications.length === 0 ? <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500">Aucune candidature ne correspond à ces filtres.</div>
          : <div className="mt-6 space-y-3">
            {visibleApplications.map((application) => {
              const status = STATUS_OPTIONS.find((option) => option.value === application.status) ?? STATUS_OPTIONS[0];
              const expanded = expandedId === application.id;
              return (
                <article key={application.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(220px,1.1fr)_minmax(210px,1fr)_minmax(220px,1fr)_190px] lg:items-center">
                    <button type="button" onClick={() => setExpandedId(expanded ? null : application.id)} className="min-w-0 text-left">
                      <span className="block truncate text-base font-extrabold text-slate-950">{application.firstName} {application.lastName}</span>
                      <span className="mt-1 block truncate text-sm text-slate-500">{application.role}{application.organization ? ` · ${application.organization}` : ''}</span>
                      <span className="mt-1 block text-xs text-slate-400">{application.email}</span>
                    </button>
                    <button type="button" onClick={() => setExpandedId(expanded ? null : application.id)} className="min-w-0 text-left">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">{THEMES[application.theme] ?? application.theme}</span>
                      <span className="mt-1 block truncate text-sm font-semibold text-slate-800">{application.talkTitle}</span>
                    </button>
                    <p className="text-xs text-slate-500">Reçue le <time dateTime={application.createdAt}>{formatDate(application.createdAt)}</time></p>
                    <select aria-label={`Statut de ${application.firstName} ${application.lastName}`} value={application.status} disabled={savingId === application.id} onChange={(event) => void updateApplication(application.id, { status: event.target.value })} className={`w-full rounded-full px-3 py-2 text-xs font-bold ring-1 ring-inset ${status.style} disabled:opacity-60`}>
                      {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </div>
                  {expanded && (
                    <div className="border-t border-slate-100 bg-slate-50/70 p-4 sm:p-6">
                      <div className="grid gap-6 lg:grid-cols-[1.4fr_.8fr]">
                        <div>
                          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Proposition d’intervention</h2>
                          <p className="mt-2 text-sm font-bold text-slate-900">{application.talkTitle}</p>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{application.talkSummary}</p>
                          <div className="mt-4 flex flex-wrap gap-2 text-xs">
                            <span className="rounded-full bg-white px-3 py-1.5 text-slate-600 ring-1 ring-slate-200">Langues : {application.languages.join(', ').toUpperCase()}</span>
                            <span className="rounded-full bg-white px-3 py-1.5 text-slate-600 ring-1 ring-slate-200">Formulaire : {application.locale.toUpperCase()}</span>
                            {application.newsletterOptIn && <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-800 ring-1 ring-emerald-200">Newsletter demandée</span>}
                          </div>
                        </div>
                        <div>
                          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Profil & liens</h2>
                          <p className="mt-2 text-sm text-slate-700">{application.role}{application.organization ? ` — ${application.organization}` : ''}</p>
                          <a href={`mailto:${application.email}`} className="mt-2 block break-all text-sm font-semibold text-red-800 underline underline-offset-2">{application.email}</a>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {application.linkedinUrl && <a href={application.linkedinUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-red-300">Ouvrir LinkedIn ↗</a>}
                            {application.cvUrl && <a href={application.cvUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-red-300">Ouvrir le CV ↗</a>}
                            {application.relatedContentUrl && <a href={application.relatedContentUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-red-300">Contenu pertinent ↗</a>}
                          </div>
                        </div>
                      </div>
                      <div className="mt-6 border-t border-slate-200 pt-5">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Notes internes <span className="font-normal normal-case tracking-normal">(visibles uniquement dans l’administration)</span>
                          <textarea maxLength={5000} rows={3} value={notesDraft[application.id] ?? ''} onChange={(event) => setNotesDraft((current) => ({ ...current, [application.id]: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-normal normal-case leading-6 tracking-normal text-slate-800 outline-none focus:border-red-700" placeholder="Échange, retour du comité, prochaines étapes…" />
                        </label>
                        <button type="button" disabled={savingId === application.id || (notesDraft[application.id] ?? '') === (application.internalNotes ?? '')} onClick={() => void updateApplication(application.id, { internalNotes: notesDraft[application.id] ?? '' })} className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{savingId === application.id ? 'Enregistrement…' : 'Enregistrer les notes'}</button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>}
      </div>
    </main>
  );
}
