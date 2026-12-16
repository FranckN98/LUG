'use client';

import { useEffect, useState } from 'react';
import { AdminLogo, AuthBackdrop } from '../components/AuthBackdrop';

const fieldClass =
  'w-full rounded-xl border border-black/10 bg-white/70 px-4 py-3 text-sm text-[#1a1a1a] placeholder-[#9a9a9a] shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] transition focus:border-[#1a1a1a] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#1a1a1a]';
const labelClass = 'mb-1.5 block text-[13px] font-medium text-[#1a1a1a]';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  // Coming from an accepted invitation: prefill the email and confirm the account exists.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prefill = params.get('email');
    if (prefill) setEmail(prefill);
    if (params.get('created') === '1') setNotice('Votre compte est créé. Connectez-vous avec votre mot de passe.');
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (res.ok) {
      // Redirect back to the originally requested admin page, or dashboard.
      // A full page load, so the admin layout is rendered for the new user.
      const from = new URLSearchParams(window.location.search).get('from');
      window.location.assign(from && from.startsWith('/admin/') && !from.startsWith('/admin/login') ? from : '/admin');
      return;
    }
    setLoading(false);
    // Show the server's message (wrong password, too many attempts, service down).
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    // A server error is not a wrong password: say so instead of blaming the credentials.
    setError(data.error ?? (res.status >= 500 ? 'Service momentanément indisponible. Réessayez dans un instant.' : 'Email ou mot de passe incorrect.'));
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <AuthBackdrop />

      <div className="relative z-10 w-full max-w-[400px]">
        <AdminLogo width={280} />

        <div className="mt-8 rounded-3xl border border-white/80 bg-white/55 p-8 shadow-[0_24px_60px_rgba(200,16,46,0.10),0_2px_6px_rgba(0,0,0,0.04)] backdrop-blur-2xl">
          <div className="mb-6 text-center">
            <h1 className="text-[22px] font-semibold tracking-tight text-[#1a1a1a]">Bon retour</h1>
            <p className="mt-1 text-sm text-[#6b6b6b]">Connectez-vous pour accéder à l’espace admin</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className={labelClass}>Adresse email</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom@exemple.com"
                autoComplete="email"
                required
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="login-password" className={labelClass}>Mot de passe</label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                autoComplete="current-password"
                required
                className={fieldClass}
              />
            </div>

            {notice && !error && (
              <p className="rounded-xl border border-[#a8d8b9] bg-[#e6f4ea] px-4 py-2.5 text-xs text-[#1d6b3d]">{notice}</p>
            )}
            {error && (
              <p role="alert" className="rounded-xl border border-[#f3b8bf] bg-[#fdecee] px-4 py-2.5 text-xs text-[#b3261e]">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 h-12 w-full rounded-xl bg-[linear-gradient(135deg,#c8102e_0%,#e0322c_100%)] text-sm font-semibold text-white shadow-[0_8px_24px_rgba(200,16,46,0.28)] transition-all duration-200 hover:shadow-[0_10px_30px_rgba(200,16,46,0.38)] hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a] focus-visible:ring-offset-2"
            >
              {loading ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#6b6b6b]">
            Accès réservé à l’équipe, sur invitation.
          </p>
        </div>
      </div>
    </div>
  );
}
