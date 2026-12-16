import { findInvite, INVITE_PROBLEM_MESSAGES } from '@/lib/adminInvites';
import { getRole } from '@/lib/roleStore';
import { MIN_PASSWORD_LENGTH } from '@/lib/password';
import AcceptInviteForm from './AcceptInviteForm';
import { AdminLogo, AuthBackdrop } from '../../components/AuthBackdrop';

export const dynamic = 'force-dynamic';

/**
 * Public page opened from the invitation email. No session needed: the
 * middleware and the admin shell let /admin/invitation/* through.
 */
export default async function InvitationPage({ params }: { params: { token: string } }) {
  const { invite, problem } = await findInvite(params.token);
  const role = invite ? await getRole(invite.role) : null;
  const roleName = role?.personalForEmail ? 'Accès sur mesure' : role?.name ?? '';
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
