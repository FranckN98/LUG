import { createHash, randomBytes } from 'crypto';
import { Resend } from 'resend';
import { prisma } from '@/lib/prisma';
import { hashPassword, MIN_PASSWORD_LENGTH } from '@/lib/password';
import { storedUserId } from '@/lib/adminRoles';
import { getRole } from '@/lib/roleStore';

export const INVITE_TTL_HOURS = 48;
const MAX_PASSWORD_LENGTH = 200;
const MAX_NAME_LENGTH = 100;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.toLowerCase().trim();
  return EMAIL_REGEX.test(email) && email.length <= 254 ? email : null;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function inviteLink(origin: string, token: string): string {
  return `${origin}/admin/invitation/${token}`;
}

/**
 * Creates an invitation and returns the raw token (only ever shown in the
 * link). Any earlier pending invitation for the same email is revoked.
 */
export async function createInvite(input: { email: string; role: string; invitedById: string }) {
  const token = randomBytes(32).toString('base64url');
  const invite = await prisma.$transaction(async (tx) => {
    await tx.adminInvite.updateMany({
      where: { email: input.email, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return tx.adminInvite.create({
      data: {
        email: input.email,
        role: input.role,
        tokenHash: hashToken(token),
        invitedById: storedUserId(input.invitedById),
        expiresAt: new Date(Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000),
      },
    });
  });
  return { invite, token };
}

export type InviteProblem = 'invalid' | 'expired' | 'used' | 'revoked';

export async function findInvite(token: string) {
  if (!token || token.length > 100) return { invite: null, problem: 'invalid' as InviteProblem };
  const invite = await prisma.adminInvite.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!invite || !(await getRole(invite.role))) return { invite: null, problem: 'invalid' as InviteProblem };
  if (invite.acceptedAt) return { invite: null, problem: 'used' as InviteProblem };
  if (invite.revokedAt) return { invite: null, problem: 'revoked' as InviteProblem };
  if (invite.expiresAt <= new Date()) return { invite: null, problem: 'expired' as InviteProblem };
  return { invite, problem: null };
}

export const INVITE_PROBLEM_MESSAGES: Record<InviteProblem, string> = {
  invalid: "Ce lien d'invitation n'est pas valide.",
  expired: "Ce lien d'invitation a expiré. Demandez une nouvelle invitation.",
  used: 'Ce lien a déjà été utilisé. Connectez-vous avec votre email et votre mot de passe.',
  revoked: "Cette invitation a été annulée ou remplacée par une plus récente. Utilisez le dernier lien reçu.",
};

/** Checks the form; returns an error message or null. */
export function validateAccountForm(input: { name: unknown; password: unknown; passwordConfirm: unknown }): string | null {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < 2 || name.length > MAX_NAME_LENGTH) return 'Indiquez votre nom (2 à 100 caractères).';
  if (typeof input.password !== 'string' || input.password.length < MIN_PASSWORD_LENGTH) {
    return `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`;
  }
  if (input.password.length > MAX_PASSWORD_LENGTH) return 'Le mot de passe est trop long.';
  if (input.password !== input.passwordConfirm) return 'Les deux mots de passe ne correspondent pas.';
  return null;
}

/**
 * Creates the account from an invitation. The email and role come from the
 * invitation, never from the form. Returns the new account's email, or an
 * error message.
 */
export async function acceptInvite(
  token: string,
  form: { name: unknown; password: unknown; passwordConfirm: unknown },
): Promise<{ email: string; userId: string } | { error: string; status: number }> {
  const formError = validateAccountForm(form);
  if (formError) return { error: formError, status: 400 };
  return createAccountFromInvite(token, { name: (form.name as string).trim(), passwordHash: await hashPassword(form.password as string) });
}

/**
 * Creates the account from an invitation with Google ("Continuer avec Google"):
 * no password. The Google address must be the invited one.
 */
export async function acceptInviteWithGoogle(
  token: string,
  identity: { email: string; name: string },
): Promise<{ email: string; userId: string } | { error: string; status: number }> {
  const { invite, problem } = await findInvite(token);
  if (!invite) return { error: INVITE_PROBLEM_MESSAGES[problem], status: 410 };
  if (invite.email !== identity.email) {
    return { error: `Ce compte Google (${identity.email}) n’est pas l’adresse invitée. Choisissez le compte Google de ${invite.email}.`, status: 403 };
  }
  return createAccountFromInvite(token, { name: identity.name.slice(0, 100), passwordHash: null });
}

async function createAccountFromInvite(
  token: string,
  account: { name: string; passwordHash: string | null },
): Promise<{ email: string; userId: string } | { error: string; status: number }> {
  const { invite, problem } = await findInvite(token);
  if (!invite) return { error: INVITE_PROBLEM_MESSAGES[problem], status: 410 };
  const { passwordHash } = account;
  try {
    const user = await prisma.$transaction(async (tx) => {
      // Marks the invitation used first, so two submissions can't both succeed.
      const claimed = await tx.adminInvite.updateMany({
        where: { id: invite.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { acceptedAt: new Date() },
      });
      if (claimed.count !== 1) throw new Error('invite_already_used');
      if (await tx.adminUser.findUnique({ where: { email: invite.email } })) throw new Error('account_exists');
      return tx.adminUser.create({
        data: { email: invite.email, name: account.name, role: invite.role, passwordHash },
      });
    });
    await prisma.adminAuditLog.create({
      data: { userId: user.id, action: 'invite_accepted', resource: 'users', resourceId: user.id, details: `role=${invite.role}` },
    });
    return { email: user.email, userId: user.id };
  } catch (error) {
    if (error instanceof Error && error.message === 'account_exists') {
      return { error: 'Un compte existe déjà pour cet email. Connectez-vous ou demandez à un owner de le réactiver.', status: 409 };
    }
    if (error instanceof Error && error.message === 'invite_already_used') {
      return { error: INVITE_PROBLEM_MESSAGES.used, status: 410 };
    }
    throw error;
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/**
 * Sends the invitation email through Resend. Returns false (without
 * throwing) when email isn't configured or fails, so the owner can copy the
 * link from the admin instead.
 */
export async function sendInviteEmail(input: { to: string; role: string; link: string; inviterName: string }): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('[admin-invite] RESEND_API_KEY is not set: invitation email not sent');
    return false;
  }
  const from = process.env.NEWSLETTER_FROM_EMAIL ?? 'Level Up in Germany <info@levelupingermany.com>';
  const roleInfo = await getRole(input.role);
  const role = roleInfo?.name ?? input.role;
  const roleDescription = roleInfo?.personalForEmail ? 'Des accès choisis spécialement pour vous par un owner.' : roleInfo?.description ?? '';
  const inviter = escapeHtml(input.inviterName);
  const html = `<!DOCTYPE html>
<html lang="fr"><body style="margin:0;background:#f6f3ef;font-family:Arial,Helvetica,sans-serif;color:#1c1414">
  <div style="max-width:520px;margin:0 auto;padding:32px 24px">
    <div style="background:#ffffff;border-radius:16px;padding:32px">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#9b1c1c">Espace admin</p>
      <h1 style="margin:0 0 16px;font-size:22px">Vous êtes invité·e dans l'admin de Level Up in Germany</h1>
      <p style="margin:0 0 12px;line-height:1.5">${inviter} vous a donné accès à l'espace d'administration du site avec le rôle <strong>${escapeHtml(role)}</strong>.</p>
      <p style="margin:0 0 24px;line-height:1.5;color:#555">${escapeHtml(roleDescription)}</p>
      <p style="margin:0 0 24px"><a href="${escapeHtml(input.link)}" style="display:inline-block;background:#9b1c1c;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px">Créer mon compte</a></p>
      <p style="margin:0 0 8px;font-size:13px;color:#555;line-height:1.5">Vous choisirez votre nom et un mot de passe d'au moins 12 caractères. Ce lien ne fonctionne qu'une fois et expire dans ${INVITE_TTL_HOURS} heures.</p>
      <p style="margin:0;font-size:12px;color:#888;line-height:1.5">Si le bouton ne marche pas, copiez ce lien dans votre navigateur :<br>${escapeHtml(input.link)}</p>
    </div>
    <p style="margin:16px 0 0;font-size:12px;color:#888;text-align:center">Vous ne vous attendiez pas à cette invitation ? Ignorez simplement cet email.</p>
  </div>
</body></html>`;
  const text = `${input.inviterName} vous a donné accès à l'admin de Level Up in Germany avec le rôle ${role}.

Créez votre compte (nom et mot de passe d'au moins 12 caractères) avec ce lien :
${input.link}

Ce lien ne fonctionne qu'une fois et expire dans ${INVITE_TTL_HOURS} heures.
Vous ne vous attendiez pas à cette invitation ? Ignorez simplement cet email.`;

  try {
    const result = await new Resend(apiKey).emails.send({
      from,
      to: input.to,
      subject: "Votre accès à l'admin Level Up in Germany",
      html,
      text,
    });
    if (result.error) {
      console.error('[admin-invite] Resend refused the email', result.error);
      return false;
    }
    return true;
  } catch (error) {
    console.error('[admin-invite] sending failed', error);
    return false;
  }
}
