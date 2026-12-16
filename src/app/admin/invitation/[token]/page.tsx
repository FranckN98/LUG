import { findInvite, INVITE_PROBLEM_MESSAGES } from '@/lib/adminInvites';
import { getRole } from '@/lib/roleStore';
import { MIN_PASSWORD_LENGTH } from '@/lib/password';
import AcceptInviteForm from './AcceptInviteForm';
import { AdminLogo, AuthBackdrop } from '../../components/AuthBackdrop';
import { googleLoginEnabled } from '@/lib/googleOAuth';

const GOOGLE_ERRORS: Record<string, string> = {
  google_mismatch: 'Ce compte Google n’est pas l’adresse invitée. Choisissez le compte Google de l’adresse ci-dessous, ou créez un mot de passe.',
  google_exists: 'Un compte existe déjà pour cette adresse. Connectez-vous depuis la page de connexion.',
  google_cancelled: 'Connexion Google annulée.',
  google_unverified: 'Cette adresse Google n’est pas vérifiée.',
  google_failed: 'La connexion avec Google a échoué. Réessayez, ou créez un mot de passe.',
  google_invite: 'Cette invitation n’est plus valable.',
};

export const dynamic = 'force-dynamic';

/**
 * Public page opened from the invitation email. No session needed: the
 * middleware and the admin shell let /admin/invitation/* through.
 */
export default async function InvitationPage({ params, searchParams }: { params: { token: string }; searchParams?: { error?: string } }) {
  const googleError = searchParams?.error ? GOOGLE_ERRORS[searchParams.error] : undefined;
  const { invite, problem } = await findInvite(params.token);
  const role = invite ? await getRole(invite.role) : null;
  const roleName = role?.name ?? '';
  const roleDescription = role?.personalForEmail ? 'Des accès choisis spécialement pour vous par un owner.' : role?.description ?? '';

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <AuthBackdrop />

      <div className="admin-surface relative z-10 w-full max-w-sm">
        <AdminLogo width={240} />
        <div className="mt-6">
        <div className="overflow-hidden rounded-3xl border border-[#ececec] bg-white shadow-[0_24px_60px_rgba(200,16,46,0.10),0_2px_6px_rgba(0,0,0,0.04)]">
          <div className="h-1 w-full rounded-t-2xl bg-[linear-gradient(90deg,#c8102e_0%,#c8102e_60%,#ffd23f_60%,#ffd23f_100%)]" />
          <div className="p-8">
          <div className="mb-6 text-center">
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.35em] text-white/35">Espace Admin</p>
            <h1 className="mt-3 text-xl font-bold text-white">{invite ? 'Créer votre compte' : 'Invitation indisponible'}</h1>
          </div>

          {invite ? (
            <>
              <div className="mb-5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm">
                <p className="text-white/50">Rôle attribué</p>
                <p className="font-semibold text-white">{roleName}</p>
                <p className="mt-1 text-xs text-white/45">{roleDescription}</p>
              </div>
              {googleError && (
                <p role="alert" className="mb-4 rounded-xl border border-[#f3b8bf] bg-[#fdecee] px-4 py-2.5 text-xs text-[#b3261e]">{googleError}</p>
              )}
              {googleLoginEnabled() && (
                <>
                  <a
                    href={`/api/admin/oauth/google/start?invite=${encodeURIComponent(params.token)}`}
                    className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#d4d4d4] bg-[rgb(255,255,255)] text-sm font-semibold text-[rgb(26,26,26)] transition hover:bg-[#f7f7f7]"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]">
                      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
                      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
                      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6H1.4a12 12 0 0 0 0 10.9l4-3.1z" />
                      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
                    </svg>
                    Créer mon compte avec Google
                  </a>
                  <p className="my-4 text-center text-xs text-white/40">ou choisissez un mot de passe</p>
                </>
              )}
              <AcceptInviteForm token={params.token} email={invite.email} minPasswordLength={MIN_PASSWORD_LENGTH} />
            </>
          ) : (
            <div className="space-y-5 text-center">
              <p className="text-sm text-white/70">{INVITE_PROBLEM_MESSAGES[problem]}</p>
              <a href="/admin/login" className="inline-block rounded-xl bg-white/10 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/15">
                Aller à la connexion
              </a>
            </div>
          )}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
