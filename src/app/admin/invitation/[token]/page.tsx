import { findInvite, INVITE_PROBLEM_MESSAGES } from '@/lib/adminInvites';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/adminRoles';
import { MIN_PASSWORD_LENGTH } from '@/lib/password';
import AcceptInviteForm from './AcceptInviteForm';

export const dynamic = 'force-dynamic';

/**
 * Public page opened from the invitation email. No session needed: the
 * middleware and the admin shell let /admin/invitation/* through.
 */
export default async function InvitationPage({ params }: { params: { token: string } }) {
  const { invite, problem } = await findInvite(params.token);

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 py-10">
      <div className="absolute inset-0 bg-gradient-to-br from-[#0d0505] via-[#1a0808] to-[#110606]" />
      <div className="absolute inset-0 opacity-40 bg-[radial-gradient(ellipse_80%_60%_at_20%_80%,rgba(233,140,11,0.18),transparent_70%)]" />
      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_60%_50%_at_80%_20%,rgba(140,26,26,0.4),transparent_65%)]" />

      <div className="relative z-10 w-full max-w-sm">
        <div className="rounded-3xl border border-white/10 bg-white/[0.06] backdrop-blur-2xl p-8 shadow-[0_32px_80px_rgba(0,0,0,0.5)]">
          <div className="mb-6 text-center">
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.35em] text-white/35">Espace Admin</p>
            <h1 className="mt-3 text-xl font-bold text-white">{invite ? 'Créer votre compte' : 'Invitation indisponible'}</h1>
          </div>

          {invite ? (
            <>
              <div className="mb-5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm">
                <p className="text-white/50">Rôle attribué</p>
                <p className="font-semibold text-white">{ROLE_LABELS[invite.role]}</p>
                <p className="mt-1 text-xs text-white/45">{ROLE_DESCRIPTIONS[invite.role]}</p>
              </div>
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
  );
}
