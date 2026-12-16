'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminNotify } from '../components/AdminToaster';

type RoleOption = { value: string; label: string; description: string };
type AdminUserRow = {
  id: string;
  email: string;
  name: string;
  role: string;
  status: 'active' | 'disabled';
  lastLoginAt: string | null;
  createdAt: string;
  twoFactorEnabled: boolean;
};
type InviteRow = {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
  createdAt: string;
  expired: boolean;
  invitedBy: { name: string } | null;
};
type LinkResult = { email: string; link: string; emailSent: boolean };

const card = 'rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6';
const input =
  'w-full rounded-xl bg-white/[0.08] border border-white/10 text-white placeholder-white/25 px-4 py-2.5 text-sm focus:outline-none focus:border-accent/50';
const smallButton =
  'rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/80 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed';

function formatDate(value: string | null): string {
  if (!value) return 'Jamais';
  return new Date(value).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}

async function readError(res: Response): Promise<string> {
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return data.error ?? 'Une erreur est survenue.';
}

export default function UsersAdmin({
  currentUserId,
  signedInWithLegacyAccount,
  roles,
  inviteTtlHours,
  minOwners,
}: {
  currentUserId: string;
  signedInWithLegacyAccount: boolean;
  roles: RoleOption[];
  inviteTtlHours: number;
  minOwners: number;
}) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [sending, setSending] = useState(false);
  const [lastLink, setLastLink] = useState<LinkResult | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const roleLabel = (value: string) => roles.find((r) => r.value === value)?.label ?? value;
  const activeOwners = users.filter((u) => u.role === 'owner' && u.status === 'active').length;

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/users', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { users: AdminUserRow[]; invites: InviteRow[] };
      setUsers(data.users);
      setInvites(data.invites);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function showLinkResult(result: LinkResult) {
    setLastLink(result);
    if (result.emailSent) adminNotify.success(`Invitation envoyée à ${result.email}.`);
    else adminNotify.info("L'email n'a pas pu partir. Copiez le lien et envoyez-le vous-même.");
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const res = await fetch('/api/admin/users/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role }),
    });
    setSending(false);
    if (!res.ok) {
      adminNotify.error(await readError(res));
      return;
    }
    const data = (await res.json()) as { link: string; emailSent: boolean };
    showLinkResult({ email: email.trim().toLowerCase(), link: data.link, emailSent: data.emailSent });
    setEmail('');
    void load();
  }

  async function resend(row: InviteRow) {
    setBusyId(row.id);
    const res = await fetch(`/api/admin/users/invites/${row.id}`, { method: 'POST' });
    setBusyId(null);
    if (!res.ok) {
      adminNotify.error(await readError(res));
      return;
    }
    const data = (await res.json()) as { link: string; emailSent: boolean };
    showLinkResult({ email: row.email, link: data.link, emailSent: data.emailSent });
    void load();
  }

  async function revoke(row: InviteRow) {
    if (!window.confirm(`Annuler l'invitation de ${row.email} ? Son lien ne marchera plus.`)) return;
    setBusyId(row.id);
    const res = await fetch(`/api/admin/users/invites/${row.id}`, { method: 'DELETE' });
    setBusyId(null);
    if (!res.ok) adminNotify.error(await readError(res));
    else adminNotify.success('Invitation annulée.');
    if (lastLink?.email === row.email) setLastLink(null);
    void load();
  }

  async function changeUser(row: AdminUserRow, change: { role?: string; status?: string; resetTwoFactor?: boolean }, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(row.id);
    const res = await fetch(`/api/admin/users/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(change),
    });
    setBusyId(null);
    if (!res.ok) adminNotify.error(await readError(res));
    else adminNotify.success('Modification enregistrée. La personne devra se reconnecter.');
    void load();
  }

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      adminNotify.success('Lien copié.');
    } catch {
      adminNotify.error('Copie impossible : sélectionnez le lien à la main.');
    }
  }

  const selectedRole = roles.find((r) => r.value === role);

  return (
    <div className="px-4 py-5 sm:px-6 sm:py-6 lg:p-8 space-y-8 max-w-5xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent/70 mb-1">Administration</p>
        <h1 className="text-2xl font-bold text-white">Utilisateurs & rôles</h1>
        <p className="mt-1 text-sm text-white/50">
          Un compte par personne. Une invitation est valable {inviteTtlHours} h et ne sert qu’une fois.
        </p>
      </div>

      {signedInWithLegacyAccount && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-sm">
          <p className="font-semibold text-white">Vous êtes connecté avec l’ancien compte partagé</p>
          <p className="mt-1 text-white/70">
            Il fonctionne seulement tant qu’aucun compte owner n’existe. Invitez-vous ci-dessous avec votre propre email et le rôle
            Owner, ouvrez le lien et choisissez votre mot de passe. Dès que votre compte owner est créé, l’ancien accès est coupé
            automatiquement : reconnectez-vous alors avec votre nouveau compte.
          </p>
        </div>
      )}

      {/* Invite */}
      <section className={card}>
        <h2 className="text-base font-semibold text-white">Inviter une personne</h2>
        <form onSubmit={invite} className="mt-4 grid gap-4 sm:grid-cols-[1fr_220px_auto] sm:items-end">
          <div>
            <label htmlFor="invite-email" className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Email</label>
            <input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@exemple.com" className={input} />
          </div>
          <div>
            <label htmlFor="invite-role" className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Rôle</label>
            <select id="invite-role" value={role} onChange={(e) => setRole(e.target.value)} className={input}>
              {roles.map((r) => (
                <option key={r.value} value={r.value} className="bg-[#1a0808]">{r.label}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={sending}
            className="h-[42px] rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-[#a82020] disabled:opacity-60"
          >
            {sending ? 'Envoi…' : "Envoyer l'invitation"}
          </button>
        </form>
        {selectedRole && <p className="mt-2 text-xs text-white/45">{selectedRole.description}</p>}

        {lastLink && (
          <div className={`mt-5 rounded-xl border px-4 py-3 text-sm ${lastLink.emailSent ? 'border-emerald-500/25 bg-emerald-500/10' : 'border-amber-500/25 bg-amber-500/10'}`}>
            <p className={lastLink.emailSent ? 'text-emerald-200' : 'text-amber-200'}>
              {lastLink.emailSent
                ? `Email envoyé à ${lastLink.email}. Vous pouvez aussi lui transmettre ce lien :`
                : `L'email n'a pas pu être envoyé à ${lastLink.email}. Transmettez-lui ce lien vous-même :`}
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-black/30 px-3 py-2 text-xs text-white/80">{lastLink.link}</code>
              <button type="button" onClick={() => copy(lastLink.link)} className={smallButton}>Copier le lien</button>
            </div>
          </div>
        )}
      </section>

      {/* Pending invites */}
      <section className={card}>
        <h2 className="text-base font-semibold text-white">Invitations en attente</h2>
        {invites.length === 0 ? (
          <p className="mt-3 text-sm text-white/40">{loading ? 'Chargement…' : 'Aucune invitation en attente.'}</p>
        ) : (
          <ul className="mt-4 divide-y divide-white/5">
            {invites.map((row) => (
              <li key={row.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{row.email}</p>
                  <p className="text-xs text-white/45">
                    {roleLabel(row.role)} · invité par {row.invitedBy?.name ?? '—'} ·{' '}
                    {row.expired ? <span className="text-amber-300">lien expiré</span> : `expire le ${formatDate(row.expiresAt)}`}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button type="button" disabled={busyId === row.id} onClick={() => resend(row)} className={smallButton}>
                    Renvoyer un nouveau lien
                  </button>
                  <button type="button" disabled={busyId === row.id} onClick={() => revoke(row)} className={smallButton}>
                    Annuler
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Users */}
      <section className={card}>
        <h2 className="text-base font-semibold text-white">Comptes</h2>
        <p className="mt-1 text-xs text-white/45">
          Un compte n’est jamais supprimé : désactivez-le quand une personne quitte l’équipe. Il doit toujours rester au moins {minOwners} owners actifs ({activeOwners} aujourd’hui).
        </p>
        {users.length === 0 ? (
          <p className="mt-3 text-sm text-white/40">{loading ? 'Chargement…' : 'Aucun compte.'}</p>
        ) : (
          <ul className="mt-4 divide-y divide-white/5">
            {users.map((row) => {
              const isMe = row.id === currentUserId;
              const disabled = row.status === 'disabled';
              return (
                <li key={row.id} className={`flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between ${disabled ? 'opacity-60' : ''}`}>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {row.name} {isMe && <span className="text-xs font-normal text-white/40">(vous)</span>}
                      {disabled && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-white/60">désactivé</span>}
                      {row.twoFactorEnabled && <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">2FA activée</span>}
                    </p>
                    <p className="truncate text-xs text-white/45">{row.email} · dernière connexion : {formatDate(row.lastLoginAt)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Rôle de ${row.name}`}
                      value={row.role}
                      disabled={isMe || busyId === row.id}
                      onChange={(e) =>
                        changeUser(row, { role: e.target.value }, `Passer ${row.name} en ${roleLabel(e.target.value)} ? La personne sera déconnectée.`)
                      }
                      className="rounded-lg bg-white/[0.08] border border-white/10 text-white text-xs px-2 py-1.5 disabled:opacity-50"
                    >
                      {roles.map((r) => (
                        <option key={r.value} value={r.value} className="bg-[#1a0808]">{r.label}</option>
                      ))}
                    </select>
                    {row.twoFactorEnabled && !isMe && (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() =>
                          changeUser(
                            row,
                            { resetTwoFactor: true },
                            `Réinitialiser la double authentification de ${row.name} ? À sa prochaine connexion, la personne devra scanner un nouveau QR code. Faites-le seulement si elle a perdu l’accès à son application.`,
                          )
                        }
                        className={smallButton}
                      >
                        Réinitialiser la 2FA
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isMe || busyId === row.id}
                      onClick={() =>
                        disabled
                          ? changeUser(row, { status: 'active' })
                          : changeUser(row, { status: 'disabled' }, `Désactiver le compte de ${row.name} ? La personne sera déconnectée immédiatement.`)
                      }
                      className={smallButton}
                    >
                      {disabled ? 'Réactiver' : 'Désactiver'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
