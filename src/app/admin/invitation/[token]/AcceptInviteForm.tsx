'use client';

import { useState } from 'react';

const inputClass =
  'w-full rounded-xl bg-white/[0.08] border border-white/10 text-white placeholder-white/25 px-4 py-3 text-sm focus:outline-none focus:border-accent/50 focus:bg-white/[0.12] transition';
const labelClass = 'block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2';

export default function AcceptInviteForm({
  token,
  email,
  minPasswordLength,
}: {
  token: string;
  email: string;
  minPasswordLength: number;
}) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const tooShort = password.length > 0 && password.length < minPasswordLength;
  const mismatch = passwordConfirm.length > 0 && password !== passwordConfirm;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < minPasswordLength) {
      setError(`Le mot de passe doit faire au moins ${minPasswordLength} caractères.`);
      return;
    }
    if (password !== passwordConfirm) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/invitations/${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password, passwordConfirm }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; email?: string };
    if (res.ok) {
      window.location.assign(`/admin/login?created=1&email=${encodeURIComponent(data.email ?? email)}`);
      return;
    }
    setLoading(false);
    setError(data.error ?? 'Le compte n’a pas pu être créé. Réessayez.');
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className={labelClass} htmlFor="invite-email">Email</label>
        <input id="invite-email" type="email" value={email} readOnly disabled className={`${inputClass} opacity-70 cursor-not-allowed`} />
      </div>

      <div>
        <label className={labelClass} htmlFor="invite-name">Votre nom</label>
        <input
          id="invite-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Prénom Nom"
          autoComplete="name"
          required
          minLength={2}
          maxLength={100}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="invite-password">Mot de passe</label>
        <input
          id="invite-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
          minLength={minPasswordLength}
          className={inputClass}
        />
        <p className={`mt-1.5 text-xs ${tooShort ? 'text-amber-300' : 'text-white/35'}`}>
          Au moins {minPasswordLength} caractères{password.length > 0 ? ` (${password.length}/${minPasswordLength})` : ''}.
        </p>
      </div>

      <div>
        <label className={labelClass} htmlFor="invite-password-confirm">Confirmer le mot de passe</label>
        <input
          id="invite-password-confirm"
          type="password"
          value={passwordConfirm}
          onChange={(e) => setPasswordConfirm(e.target.value)}
          autoComplete="new-password"
          required
          className={inputClass}
        />
        {mismatch && <p className="mt-1.5 text-xs text-amber-300">Les deux mots de passe ne correspondent pas.</p>}
      </div>

      {error && (
        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full mt-2 h-12 rounded-xl bg-primary text-white font-semibold text-sm tracking-wide shadow-[0_4px_20px_rgba(140,26,26,0.4)] hover:bg-[#a82020] active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none"
      >
        {loading ? 'Création…' : 'Créer mon compte'}
      </button>
    </form>
  );
}
