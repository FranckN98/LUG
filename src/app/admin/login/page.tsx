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
  // Owners confirm each login with a code from their authenticator app.
  const [step, setStep] = useState<'credentials' | 'verify' | 'setup'>('credentials');
  const [code, setCode] = useState('');
  const [setupInfo, setSetupInfo] = useState<{ qrDataUrl: string; uri: string; secret: string; account: string } | null>(null);

  function goToAdmin() {
    // Redirect back to the originally requested admin page, or dashboard.
    // A full page load, so the admin layout is rendered for the new user.
    const from = new URLSearchParams(window.location.search).get('from');
    window.location.assign(from && from.startsWith('/admin/') && !from.startsWith('/admin/login') ? from : '/admin');
  }

  async function startSetup() {
    const res = await fetch('/api/admin/two-factor/setup', { cache: 'no-store' });
    const data = (await res.json().catch(() => ({}))) as { error?: string; qrDataUrl?: string; uri?: string; secret?: string; account?: string };
    if (!res.ok || !data.qrDataUrl) {
      setStep('credentials');
      setError(data.error ?? 'Impossible de préparer la double authentification. Reconnectez-vous.');
      return;
    }
    setSetupInfo({ qrDataUrl: data.qrDataUrl, uri: data.uri ?? '', secret: data.secret ?? '', account: data.account ?? '' });
  }

  async function handleCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await fetch('/api/admin/two-factor/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    if (res.ok) {
      goToAdmin();
      return;
    }
    setLoading(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.status === 401 && data.error?.startsWith('Session expirée')) {
      setStep('credentials');
      setPassword('');
    }
    setCode('');
    setError(data.error ?? (res.status >= 500 ? 'Service momentanément indisponible. Réessayez dans un instant.' : 'Code incorrect.'));
  }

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
      const data = (await res.json().catch(() => ({}))) as { twoFactor?: 'verify' | 'setup' };
      if (data.twoFactor) {
        setLoading(false);
        setCode('');
        setNotice('');
        setStep(data.twoFactor);
        if (data.twoFactor === 'setup') await startSetup();
        return;
      }
      goToAdmin();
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
            <h1 className="text-[22px] font-semibold tracking-tight text-[#1a1a1a]">
              {step === 'credentials' ? 'Bon retour' : step === 'verify' ? 'Code de vérification' : 'Double authentification'}
            </h1>
            <p className="mt-1 text-sm text-[#6b6b6b]">
              {step === 'credentials' ? 'Connectez-vous pour accéder à l’espace admin' : 'Une étape de plus pour protéger votre compte'}
            </p>
          </div>

          {step === 'credentials' && (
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
          )}

          {step === 'verify' && (
            <form onSubmit={handleCode} className="space-y-4">
              <p className="text-center text-sm text-[#4a4a4a]">
                Ouvrez votre application d’authentification (Mots de passe d’Apple, Google Authenticator…) et saisissez le code affiché pour <strong>Level Up in Germany Admin</strong>.
              </p>
              <div>
                <label htmlFor="login-code" className={labelClass}>Code à 6 chiffres</label>
                <input
                  id="login-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]*"
                  maxLength={7}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/[^0-9 ]/g, ''))}
                  placeholder="123 456"
                  autoFocus
                  required
                  className={`${fieldClass} text-center text-lg tracking-[0.3em]`}
                />
              </div>
              {error && (
                <p role="alert" className="rounded-xl border border-[#f3b8bf] bg-[#fdecee] px-4 py-2.5 text-xs text-[#b3261e]">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading || code.replace(/\s/g, '').length !== 6}
                className="mt-2 h-12 w-full rounded-xl bg-[linear-gradient(135deg,#c8102e_0%,#e0322c_100%)] text-sm font-semibold text-white shadow-[0_8px_24px_rgba(200,16,46,0.28)] transition-all duration-200 hover:shadow-[0_10px_30px_rgba(200,16,46,0.38)] hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a] focus-visible:ring-offset-2"
              >
                {loading ? 'Vérification…' : 'Valider le code'}
              </button>
              <button type="button" onClick={() => { setStep('credentials'); setError(''); setCode(''); setPassword(''); }} className="w-full text-center text-xs text-[#6b6b6b] hover:text-[#1a1a1a]">
                ← Revenir à l’email et au mot de passe
              </button>
            </form>
          )}

          {step === 'setup' && (
            <form onSubmit={handleCode} className="space-y-4">
              <div className="rounded-xl border border-[#f1dd8f] bg-[#fff8db] px-4 py-3 text-xs text-[#6b4e00]">
                Les owners doivent activer la double authentification. Cela se fait une seule fois.
              </div>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-[#4a4a4a]">
                <li>Scannez ce QR code avec l’appareil photo de votre iPhone ou votre application d’authentification.</li>
                <li>Saisissez le code à 6 chiffres qu’elle affiche.</li>
              </ol>
              {setupInfo ? (
                <div className="flex flex-col items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={setupInfo.qrDataUrl} alt="QR code à scanner avec votre application d’authentification" width={200} height={200} className="rounded-xl border border-black/10 bg-white p-2" />
                  <a href={setupInfo.uri} className="text-xs font-medium text-[#1a1a1a] underline underline-offset-2 md:hidden">Sur ce téléphone : ajouter le code directement</a>
                  <details className="w-full text-center text-xs text-[#6b6b6b]">
                    <summary className="cursor-pointer">Impossible de scanner ? Saisir la clé à la main</summary>
                    <p className="mt-2 select-all break-all rounded-lg bg-black/5 px-3 py-2 font-mono text-[13px] text-[#1a1a1a]">{setupInfo.secret}</p>
                    <p className="mt-1">Compte : {setupInfo.account}</p>
                  </details>
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-[#6b6b6b]">Préparation du QR code…</p>
              )}
              <div>
                <label htmlFor="login-code" className={labelClass}>Code à 6 chiffres</label>
                <input
                  id="login-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]*"
                  maxLength={7}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/[^0-9 ]/g, ''))}
                  placeholder="123 456"
                  autoFocus
                  required
                  className={`${fieldClass} text-center text-lg tracking-[0.3em]`}
                />
              </div>
              {error && (
                <p role="alert" className="rounded-xl border border-[#f3b8bf] bg-[#fdecee] px-4 py-2.5 text-xs text-[#b3261e]">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading || code.replace(/\s/g, '').length !== 6}
                className="mt-2 h-12 w-full rounded-xl bg-[linear-gradient(135deg,#c8102e_0%,#e0322c_100%)] text-sm font-semibold text-white shadow-[0_8px_24px_rgba(200,16,46,0.28)] transition-all duration-200 hover:shadow-[0_10px_30px_rgba(200,16,46,0.38)] hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a] focus-visible:ring-offset-2"
              >
                {loading ? 'Vérification…' : 'Activer et me connecter'}
              </button>
              <button type="button" onClick={() => { setStep('credentials'); setError(''); setCode(''); setPassword(''); }} className="w-full text-center text-xs text-[#6b6b6b] hover:text-[#1a1a1a]">
                ← Revenir à l’email et au mot de passe
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-[#6b6b6b]">
            Accès réservé à l’équipe, sur invitation.
          </p>
        </div>
      </div>
    </div>
  );
}
