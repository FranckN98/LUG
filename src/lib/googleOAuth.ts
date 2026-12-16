import { createHash, randomBytes } from 'crypto';

/**
 * "Continuer avec Google" for the admin (OAuth 2.0 authorization code flow
 * with PKCE). Off until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set:
 * create an OAuth client (type "Web application") in Google Cloud and add
 * https://<site>/api/admin/oauth/google/callback as an authorized redirect URI.
 */

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

export const OAUTH_COOKIE = 'admin_oauth';
export const OAUTH_TTL_SECONDS = 10 * 60;

export function googleLoginEnabled(): boolean {
  return !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
}

export function callbackUrl(origin: string): string {
  return `${origin}/api/admin/oauth/google/callback`;
}

function randomToken(): string {
  return randomBytes(32).toString('base64url');
}

/** What the browser keeps (signed) between the redirect to Google and the way back. */
export type OAuthState = { state: string; verifier: string; nonce: string; invite?: string };

export function newOAuthState(invite?: string): OAuthState {
  return { state: randomToken(), verifier: randomToken(), nonce: randomToken(), ...(invite ? { invite } : {}) };
}

export function authorizationUrl(origin: string, s: OAuthState): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? '',
    redirect_uri: callbackUrl(origin),
    response_type: 'code',
    scope: 'openid email profile',
    state: s.state,
    nonce: s.nonce,
    code_challenge: createHash('sha256').update(s.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return `${AUTH_URL}?${params.toString()}`;
}

export type GoogleIdentity = { email: string; name: string };

/**
 * Exchanges the code for Google's ID token and checks it. The token comes
 * straight from Google's token endpoint over HTTPS, authenticated with our
 * client secret, so its claims are checked here rather than its signature
 * (as Google's documentation allows for this case).
 */
export async function exchangeCode(origin: string, code: string, s: OAuthState): Promise<GoogleIdentity | { error: string }> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      redirect_uri: callbackUrl(origin),
      grant_type: 'authorization_code',
      code_verifier: s.verifier,
    }),
  }).catch(() => null);
  if (!res || !res.ok) return { error: 'token_exchange' };
  const data = (await res.json().catch(() => ({}))) as { id_token?: string };
  if (!data.id_token) return { error: 'token_exchange' };

  const [, payload] = data.id_token.split('.');
  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(Buffer.from(payload ?? '', 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return { error: 'bad_token' };
  }
  const now = Math.floor(Date.now() / 1000);
  if (!ISSUERS.includes(String(claims.iss))) return { error: 'bad_token' };
  if (claims.aud !== process.env.GOOGLE_CLIENT_ID) return { error: 'bad_token' };
  if (typeof claims.exp !== 'number' || claims.exp <= now) return { error: 'bad_token' };
  if (claims.nonce !== s.nonce) return { error: 'bad_token' };
  if (claims.email_verified !== true || typeof claims.email !== 'string') return { error: 'unverified_email' };

  const email = claims.email.toLowerCase().trim();
  const name = typeof claims.name === 'string' && claims.name.trim() ? claims.name.trim() : email.split('@')[0];
  return { email, name };
}
