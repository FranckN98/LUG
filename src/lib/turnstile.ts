type SiteverifyResponse = { success: boolean; ['error-codes']?: string[] };

/** True only when both the server secret and the public site key are set. */
export function isTurnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim() && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
}

export async function verifyTurnstileToken(token: string | undefined): Promise<boolean> {
  // A trailing newline pasted into the hosting dashboard makes Cloudflare reject the secret.
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return process.env.NODE_ENV !== 'production';
  }
  if (!token || typeof token !== 'string') return false;

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret, response: token }),
  });

  const data = (await res.json()) as SiteverifyResponse;
  return data.success === true;
}
