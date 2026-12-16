'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminNotify } from '../components/AdminToaster';
import PermissionEditor from './PermissionEditor';

type RoleRow = {
  key: string;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  isOwner: boolean;
  personalForEmail: string | null;
  members: number;
};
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

const CUSTOM = '__custom__';
const card = 'rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6';
const input =
  'w-full rounded-xl bg-white/[0.08] border border-white/10 text-white placeholder-white/25 px-4 py-2.5 text-sm focus:outline-none focus:border-accent/50';
const smallButton =
  'rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/80 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed';
const primaryButton = 'rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#a82020] disabled:opacity-60';
const label = 'block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2';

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
  inviteTtlHours,
  minOwners,
}: {
  currentUserId: string;
  signedInWithLegacyAccount: boolean;
  inviteTtlHours: number;
  minOwners: number;
}) {
  const [tab, setTab] = useState<'users' | 'roles'>('users');
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Invitation form
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');
  const [invitePermissions, setInvitePermissions] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [lastLink, setLastLink] = useState<LinkResult | null>(null);

  // "Modifier les accès" of one person
  const [accessUserId, setAccessUserId] = useState<string | null>(null);
  const [accessDraft, setAccessDraft] = useState<string[]>([]);

  // Role editor (key, or "new")
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [roleDraft, setRoleDraft] = useState<{ name: string; description: string; permissions: string[] }>({ name: '', description: '', permissions: [] });

  const sharedRoles = roles.filter((r) => !r.personalForEmail);
  const presets = sharedRoles.filter((r) => !r.isOwner).map((r) => ({ key: r.key, name: r.name, permissions: r.permissions }));
  const roleOf = (key: string) => roles.find((r) => r.key === key);
  const roleLabel = (key: string) => {
    const role = roleOf(key);
    if (!role) return key;
    return role.personalForEmail ? `${role.name} (sur mesure)` : role.name;
  };
  const activeOwners = users.filter((u) => u.role === 'owner' && u.status === 'active').length;

  const load = useCallback(async () => {
    const [usersRes, rolesRes] = await Promise.all([
      fetch('/api/admin/users', { cache: 'no-store' }),
      fetch('/api/admin/roles', { cache: 'no-store' }),
    ]);
    if (usersRes.ok) {
      const data = (await usersRes.json()) as { users: AdminUserRow[]; invites: InviteRow[] };
      setUsers(data.users);
      setInvites(data.invites);
    }
    if (rolesRes.ok) {
      const data = (await rolesRes.json()) as { roles: RoleRow[] };
      setRoles(data.roles);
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
    if (inviteRole === CUSTOM && invitePermissions.length === 0) {
      adminNotify.error('Cochez au moins un accès pour cette personne.');
      return;
    }
    setSending(true);
    const res = await fetch('/api/admin/users/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inviteRole === CUSTOM ? { email, permissions: invitePermissions } : { email, role: inviteRole }),
    });
    setSending(false);
    if (!res.ok) {
      adminNotify.error(await readError(res));
      return;
    }
    const data = (await res.json()) as { link: string; emailSent: boolean };
    showLinkResult({ email: email.trim().toLowerCase(), link: data.link, emailSent: data.emailSent });
    setEmail('');
    setInvitePermissions([]);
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

  async function patchUser(row: AdminUserRow, body: Record<string, unknown>, confirmText?: string, success = 'Modification enregistrée.') {
    if (confirmText && !window.confirm(confirmText)) return false;
    setBusyId(row.id);
    const res = await fetch(`/api/admin/users/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setBusyId(null);
    if (!res.ok) {
      adminNotify.error(await readError(res));
      void load();
      return false;
    }
    adminNotify.success(success);
    void load();
    return true;
  }

  function openAccess(row: AdminUserRow) {
    setAccessUserId(row.id);
    setAccessDraft([...(roleOf(row.role)?.permissions ?? [])]);
  }

  async function saveAccess(row: AdminUserRow) {
    const ok = await patchUser(row, { permissions: accessDraft }, undefined, `Accès de ${row.name} mis à jour.`);
    if (ok) setAccessUserId(null);
  }

  function openRole(role: RoleRow | null) {
    if (role) {
      setEditingRole(role.key);
      setRoleDraft({ name: role.name, description: role.description, permissions: [...role.permissions] });
    } else {
      setEditingRole('new');
      setRoleDraft({ name: '', description: '', permissions: [] });
    }
  }

  async function saveRole() {
    const isNew = editingRole === 'new';
    const res = await fetch(isNew ? '/api/admin/roles' : `/api/admin/roles/${editingRole}`, {
      method: isNew ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(roleDraft),
    });
    if (!res.ok) {
      adminNotify.error(await readError(res));
      return;
    }
    adminNotify.success(isNew ? 'Rôle créé.' : 'Rôle mis à jour. Les accès changent immédiatement pour ses membres.');
    setEditingRole(null);
    void load();
  }

  async function removeRole(role: RoleRow) {
    if (!window.confirm(`Supprimer le rôle « ${role.name} » ?`)) return;
    const res = await fetch(`/api/admin/roles/${role.key}`, { method: 'DELETE' });
    if (!res.ok) adminNotify.error(await readError(res));
    else adminNotify.success('Rôle supprimé.');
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

  const selectedRole = inviteRole === CUSTOM ? null : roleOf(inviteRole);
  const roleEditor = (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="role-name" className={label}>Nom du rôle</label>
          <input id="role-name" value={roleDraft.name} onChange={(e) => setRoleDraft({ ...roleDraft, name: e.target.value })} placeholder="Ex. Bénévole billetterie" className={input} />
        </div>
        <div>
          <label htmlFor="role-description" className={label}>Description</label>
          <input id="role-description" value={roleDraft.description} onChange={(e) => setRoleDraft({ ...roleDraft, description: e.target.value })} placeholder="À quoi sert ce rôle" className={input} />
        </div>
      </div>
      <PermissionEditor value={roleDraft.permissions} onChange={(permissions) => setRoleDraft({ ...roleDraft, permissions })} presets={presets} />
      <div className="flex gap-2">
        <button type="button" onClick={() => void saveRole()} className={primaryButton}>
          {editingRole === 'new' ? 'Créer le rôle' : 'Enregistrer'}
        </button>
        <button type="button" onClick={() => setEditingRole(null)} className={smallButton}>Annuler</button>
      </div>
    </div>
  );

  return (
    <div className="px-4 py-5 sm:px-6 sm:py-6 lg:p-8 space-y-6 max-w-5xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent/70 mb-1">Administration</p>
        <h1 className="text-2xl font-bold text-white">Utilisateurs & rôles</h1>
        <p className="mt-1 text-sm text-white/50">Un compte par personne, et des accès choisis section par section.</p>
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Utilisateurs et rôles" className="flex gap-1 border-b border-white/10">
        {([['users', 'Utilisateurs'], ['roles', 'Rôles']] as const).map(([key, text]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            type="button"
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition ${tab === key ? 'border-primary text-white' : 'border-transparent text-white/50 hover:text-white'}`}
          >
            {text}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <>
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
            <p className="mt-1 text-xs text-white/45">L’invitation est valable {inviteTtlHours} h et ne sert qu’une fois.</p>
            <form onSubmit={invite} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_240px_auto] sm:items-end">
                <div>
                  <label htmlFor="invite-email" className={label}>Email</label>
                  <input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@exemple.com" className={input} />
                </div>
                <div>
                  <label htmlFor="invite-role" className={label}>Rôle</label>
                  <select id="invite-role" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className={input}>
                    {sharedRoles.map((r) => (
                      <option key={r.key} value={r.key} className="bg-[#1a0808]">{r.name}</option>
                    ))}
                    <option value={CUSTOM} className="bg-[#1a0808]">Membre Level Up (accès sur mesure)…</option>
                  </select>
                </div>
                <button type="submit" disabled={sending} className={`${primaryButton} h-[42px]`}>
                  {sending ? 'Envoi…' : "Envoyer l'invitation"}
                </button>
              </div>
              {selectedRole && <p className="text-xs text-white/45">{selectedRole.description}</p>}
              {inviteRole === CUSTOM && (
                <div className="space-y-2">
                  <p className="text-xs text-white/55">Choisissez exactement ce que cette personne pourra voir et faire.</p>
                  <PermissionEditor value={invitePermissions} onChange={setInvitePermissions} presets={presets} />
                </div>
              )}
            </form>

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
                      <button type="button" disabled={busyId === row.id} onClick={() => resend(row)} className={smallButton}>Renvoyer un nouveau lien</button>
                      <button type="button" disabled={busyId === row.id} onClick={() => revoke(row)} className={smallButton}>Annuler</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Accounts */}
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
                  const ownRole = roleOf(row.role);
                  const editingAccess = accessUserId === row.id;
                  return (
                    <li key={row.id} className={`py-3 ${disabled ? 'opacity-60' : ''}`}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {row.name} {isMe && <span className="text-xs font-normal text-white/40">(vous)</span>}
                            {disabled && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-white/60">désactivé</span>}
                            {row.twoFactorEnabled && <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">2FA activée</span>}
                          </p>
                          <p className="truncate text-xs text-white/45">{row.email} · dernière connexion : {formatDate(row.lastLoginAt)}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            aria-label={`Rôle de ${row.name}`}
                            value={row.role}
                            disabled={isMe || busyId === row.id}
                            onChange={(e) =>
                              void patchUser(row, { role: e.target.value }, `Passer ${row.name} en ${roleLabel(e.target.value)} ? La personne sera déconnectée.`)
                            }
                            className="rounded-lg bg-white/[0.08] border border-white/10 text-white text-xs px-2 py-1.5 disabled:opacity-50"
                          >
                            {sharedRoles.map((r) => (
                              <option key={r.key} value={r.key} className="bg-[#1a0808]">{r.name}</option>
                            ))}
                            {ownRole?.personalForEmail && (
                              <option value={ownRole.key} className="bg-[#1a0808]">Membre Level Up (sur mesure)</option>
                            )}
                          </select>
                          {!isMe && row.role !== 'owner' && (
                            <button type="button" disabled={busyId === row.id} onClick={() => (editingAccess ? setAccessUserId(null) : openAccess(row))} className={smallButton}>
                              {editingAccess ? 'Fermer' : 'Modifier les accès'}
                            </button>
                          )}
                          {row.twoFactorEnabled && !isMe && (
                            <button
                              type="button"
                              disabled={busyId === row.id}
                              onClick={() =>
                                void patchUser(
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
                                ? void patchUser(row, { status: 'active' })
                                : void patchUser(row, { status: 'disabled' }, `Désactiver le compte de ${row.name} ? La personne sera déconnectée immédiatement.`)
                            }
                            className={smallButton}
                          >
                            {disabled ? 'Réactiver' : 'Désactiver'}
                          </button>
                        </div>
                      </div>
                      {editingAccess && (
                        <div className="mt-3 space-y-3">
                          <p className="text-xs text-white/55">
                            Ces accès ne concernent que {row.name}. {ownRole?.personalForEmail ? '' : `Son rôle actuel (${roleLabel(row.role)}) n’est pas modifié pour les autres.`}
                          </p>
                          <PermissionEditor value={accessDraft} onChange={setAccessDraft} presets={presets} />
                          <div className="flex gap-2">
                            <button type="button" disabled={busyId === row.id} onClick={() => void saveAccess(row)} className={primaryButton}>Enregistrer ses accès</button>
                            <button type="button" onClick={() => setAccessUserId(null)} className={smallButton}>Annuler</button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      {tab === 'roles' && (
        <>
          <section className={card}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Rôles</h2>
                <p className="mt-1 text-xs text-white/45">
                  Un rôle regroupe des accès. Le modifier change immédiatement les accès de toutes les personnes qui l’ont.
                </p>
              </div>
              {editingRole !== 'new' && (
                <button type="button" onClick={() => openRole(null)} className={primaryButton}>Nouveau rôle</button>
              )}
            </div>
            {editingRole === 'new' && <div className="mt-5">{roleEditor}</div>}
          </section>

          {sharedRoles.map((role) => (
            <section key={role.key} className={card}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    {role.name}
                    {!role.isSystem && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/60">personnalisé</span>}
                  </p>
                  {role.description && <p className="mt-0.5 text-xs text-white/50">{role.description}</p>}
                  <p className="mt-1 text-xs text-white/40">
                    {role.members} membre{role.members > 1 ? 's' : ''} ·{' '}
                    {role.isOwner ? 'tous les accès' : `${new Set(role.permissions.map((p) => p.split(':')[0])).size} section(s)`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {role.isOwner ? (
                    <span className="text-xs text-white/40">Verrouillé : toujours tous les accès</span>
                  ) : (
                    <>
                      {editingRole !== role.key && (
                        <button type="button" onClick={() => openRole(role)} className={smallButton}>Modifier</button>
                      )}
                      {!role.isSystem && role.members === 0 && (
                        <button type="button" onClick={() => void removeRole(role)} className={smallButton}>Supprimer</button>
                      )}
                    </>
                  )}
                </div>
              </div>
              {editingRole === role.key && <div className="mt-5">{roleEditor}</div>}
            </section>
          ))}

          {roles.some((r) => r.personalForEmail) && (
            <section className={card}>
              <h2 className="text-base font-semibold text-white">Membres Level Up (accès sur mesure)</h2>
              <p className="mt-1 text-xs text-white/45">Des accès propres à une seule personne. Modifiez-les depuis l’onglet Utilisateurs.</p>
              <ul className="mt-3 divide-y divide-white/5">
                {roles
                  .filter((r) => r.personalForEmail)
                  .map((r) => (
                    <li key={r.key} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-white/80">{r.personalForEmail}</span>
                      <span className="text-xs text-white/40">{new Set(r.permissions.map((p) => p.split(':')[0])).size} section(s)</span>
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
