import { Resend } from 'resend';
import { TWO_FACTOR_TTL_SECONDS } from '@/lib/adminAuth';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** "r***@gmail.com": shown on the login page so the person knows where to look. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  return `${local.slice(0, 1)}${'*'.repeat(Math.max(1, Math.min(local.length - 1, 4)))}@${domain}`;
}

/**
 * Sends an owner's login code. Returns false when it can't be sent. Without
 * RESEND_API_KEY outside production (local development), the code is printed
 * in the server console instead, so the login can be tested.
 */
export async function sendLoginCodeEmail(input: { to: string; name: string; code: string }): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[admin-login] RESEND_API_KEY is not set: login code for ${input.to} is ${input.code} (development only)`);
      return true;
    }
    console.error('[admin-login] RESEND_API_KEY is not set: login code not sent');
    return false;
  }
  const minutes = Math.round(TWO_FACTOR_TTL_SECONDS / 60);
  const from = process.env.NEWSLETTER_FROM_EMAIL ?? 'Level Up in Germany <info@levelupingermany.com>';
  const html = `<!DOCTYPE html>
<html lang="fr"><body style="margin:0;background:#f6f3ef;font-family:Arial,Helvetica,sans-serif;color:#1c1414">
  <div style="max-width:480px;margin:0 auto;padding:32px 24px">
    <div style="background:#ffffff;border-radius:16px;padding:32px;text-align:center">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#9b1c1c">Espace admin</p>
      <h1 style="margin:0 0 12px;font-size:20px">Votre code de connexion</h1>
      <p style="margin:0 0 24px;line-height:1.5;color:#555">Bonjour ${escapeHtml(input.name)}, saisissez ce code pour terminer votre connexion à l'admin de Level Up in Germany.</p>
      <p style="margin:0 0 24px;font-size:34px;font-weight:bold;letter-spacing:8px;color:#1a1a1a">${input.code}</p>
      <p style="margin:0;font-size:13px;color:#777;line-height:1.5">Il est valable ${minutes} minutes et ne sert qu'une fois.<br>Ce n'était pas vous ? Ignorez cet email et changez votre mot de passe.</p>
    </div>
  </div>
</body></html>`;
  const text = `Votre code de connexion à l'admin Level Up in Germany : ${input.code}\nValable ${minutes} minutes, une seule fois.\nCe n'était pas vous ? Ignorez cet email et changez votre mot de passe.`;
  try {
    const result = await new Resend(apiKey).emails.send({ from, to: input.to, subject: "Votre code de connexion à l’admin Level Up", html, text });
    if (result.error) {
      console.error('[admin-login] Resend refused the login code email', result.error);
      return false;
    }
    return true;
  } catch (error) {
    console.error('[admin-login] sending the login code failed', error);
    return false;
  }
}
