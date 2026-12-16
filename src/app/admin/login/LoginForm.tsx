'use client';

import { useEffect, useState } from 'react';
import { AdminLogo, AuthBackdrop } from '../components/AuthBackdrop';

const fieldClass =
  'w-full rounded-xl border border-black/10 bg-white/70 px-4 py-3 text-sm text-[#1a1a1a] placeholder-[#9a9a9a] shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] transition focus:border-[#1a1a1a] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#1a1a1a]';
const labelClass = 'mb-1.5 block text-[13px] font-medium text-[#1a1a1a]';
const primaryButton =
  'mt-2 h-12 w-full rounded-xl bg-[linear-gradient(135deg,#c8102e_0%,#e0322c_100%)] text-sm font-semibold text-white shadow-[0_8px_24px_rgba(200,16,46,0.28)] transition-all duration-200 hover:shadow-[0_10px_30px_rgba(200,16,46,0.38)] hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a] focus-visible:ring-offset-2';

/** Messages for ?error=... set by the Google sign-in. */
const GOOGLE_ERRORS: Record<string, string> = {
  google_off: 'La connexion avec Google n’est pas encore activée.',
  google_cancelled: 'Connexion Google annulée.',
  google_failed: 'La connexion avec Google a échoué. Réessayez.',
  google_unverified: 'Cette adresse Google n’est pas vérifiée.',
  google_unknown: 'Aucun compte admin n’est lié à cette adresse Google. Utilisez l’adresse de votre invitation, ou demandez une invitation à un owner.',
};

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6H1.4a12 12 0 0 0 0 10.9l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
    </svg>
  );
}

export default function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  // Owners confirm a password login with a 6-digit code sent by email.
  const [step, setStep] = useState<'credentials' | 'code'>('credentials');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');

  // From an accepted invitation (email prefilled) or a failed Google sign-in.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prefill = params.get('email');
    if (prefill) setEmail(prefill);
    if (params.get('created') === '1') setNotice('Votre compte est créé. Connectez-vous avec votre mot de passe.');
    const googleError = params.get('error');
    if (googleError && GOOGLE_ERRORS[googleError]) setError(GOOGLE_ERRORS[googleError]);
  }, []);

  function goToAdmin() {
    // A full page load, so the admin layout is rendered for the new user.
    const from = new URLSearchParams(window.location.search).get('from');
    window.location.assign(from && from.startsWith('/admin/') && !from.startsWith('/admin/login') ? from : '/admin');
  }

  async function readError(res: Response, fallback: string): Promise<string> {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    // A server error is not a wrong password: say so instead of blaming the credentials.
    return data.error ?? (res.status >= 500 ? 'Service momentanément indisponible. Réessayez dans un instant.' : fallback);
  }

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
      const data = (await res.json().catch(() => ({}))) as { twoFactor?: 'email'; sentTo?: string };
      if (data.twoFactor === 'email') {
        setLoading(false);
        setNotice('');
        setCode('');
        setSentTo(data.sentTo ?? '');
        setStep('code');
        return;
      }
      goToAdmin();
      return;
    }
    setLoading(false);
    setError(await readError(res, 'Email ou mot de passe incorrect.'));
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
    setCode('');
    const message = await readError(res, 'Code incorrect.');
    if (res.status === 401 && /Reconnectez-vous/.test(message)) {
      setStep('credentials');
      setPassword('');
    }
    setError(message);
  }

  async function resendCode() {
    setError('');
    setNotice('');
    const res = await fetch('/api/admin/two-factor/resend', { method: 'POST' });
    if (!res.ok) {
      setError(await readError(res, 'Impossible d’envoyer un nouveau code.'));
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { sentTo?: string };
    if (data.sentTo) setSentTo(data.sentTo);
    setNotice('Nouveau code envoyé. Le précédent ne fonctionne plus.');
  }

  const messages = (
    <>
      {notice && !error && (
        <p className="rounded-xl border border-[#a8d8b9] bg-[#e6f4ea] px-4 py-2.5 text-xs text-[#1d6b3d]">{notice}</p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-[#f3b8bf] bg-[#fdecee] px-4 py-2.5 text-xs text-[#b3261e]">{error}</p>
      )}
    </>
  );

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <AuthBackdrop />

      <div className="relative z-10 w-full max-w-[400px]">
        <AdminLogo width={280} />

        <div className="mt-8 rounded-3xl border border-white/80 bg-white/55 p-8 shadow-[0_24px_60px_rgba(200,16,46,0.10),0_2px_6px_rgba(0,0,0,0.04)] backdrop-blur-2xl">
          <div className="mb-6 text-center">
            <h1 className="text-[22px] font-semibold tracking-tight text-[#1a1a1a]">{step === 'credentials' ? 'Bon retour' : 'Vérifiez votre email'}</h1>
            <p className="mt-1 text-sm text-[#6b6b6b]">
              {step === 'credentials' ? 'Connectez-vous pour accéder à l’espace admin' : `Un code à 6 chiffres a été envoyé à ${sentTo || 'votre adresse'}.`}
            </p>
          </div>

          {step === 'credentials' && (
            <div className="space-y-4">
              {googleEnabled && (
                <>
                  <a
                    href="/api/admin/oauth/google/start"
                    className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-black/10 bg-white text-sm font-semibold text-[#1a1a1a] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition hover:bg-[#f7f7f7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a] focus-visible:ring-offset-2"
                  >
                    <GoogleIcon />
                    Continuer avec Google
                  </a>
                  <div className="flex items-center gap-3 text-xs text-[#8a8a8a]">
                    <span className="h-px flex-1 bg-black/10" />
                    ou avec votre mot de passe
                    <span className="h-px flex-1 bg-black/10" />
                  </div>
                </>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className={labelClass}>Adresse email</label>
                  <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@exemple.com" autoComplete="email" required className={fieldClass} />
                </div>
                <div>
                  <label htmlFor="login-password" className={labelClass}>Mot de passe</label>
                  <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" autoComplete="current-password" required className={fieldClass} />
                </div>
                {messages}
                <button type="submit" disabled={loading} className={primaryButton}>
                  {loading ? 'Connexion…' : 'Se connecter'}
                </button>
              </form>
            </div>
          )}

          {step === 'code' && (
            <form onSubmit={handleCode} className="space-y-4">
              <div>
                <label htmlFor="login-code" className={labelClass}>Code reçu par email</label>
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
                <p className="mt-1.5 text-xs text-[#6b6b6b]">Valable 10 minutes. Pensez à vérifier vos spams.</p>
              </div>
              {messages}
              <button type="submit" disabled={loading || code.replace(/\s/g, '').length !== 6} className={primaryButton}>
                {loading ? 'Vérification…' : 'Valider le code'}
              </button>
              <div className="flex items-center justify-between text-xs">
                <button type="button" onClick={() => void resendCode()} className="font-medium text-[#1a1a1a] underline underline-offset-2">
                  Renvoyer un code
                </button>
                <button type="button" onClick={() => { setStep('credentials'); setError(''); setNotice(''); setCode(''); setPassword(''); }} className="text-[#6b6b6b] hover:text-[#1a1a1a]">
                  ← Revenir
                </button>
              </div>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-[#6b6b6b]">Accès réservé à l’équipe, sur invitation.</p>
        </div>
      </div>
    </div>
  );
}
