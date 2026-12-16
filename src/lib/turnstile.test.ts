import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isTurnstileConfigured, verifyTurnstileToken } from '@/lib/turnstile';

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv('TURNSTILE_SECRET_KEY', '');
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('isTurnstileConfigured', () => {
  it('is false when neither key is set', () => {
    expect(isTurnstileConfigured()).toBe(false);
  });

  it('is false when only one of the two keys is set', () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
    expect(isTurnstileConfigured()).toBe(false);
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'site');
    expect(isTurnstileConfigured()).toBe(false);
  });

  it('ignores keys that only contain whitespace', () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', ' \n');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'site');
    expect(isTurnstileConfigured()).toBe(false);
  });

  it('is true when both keys are set', () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'site');
    expect(isTurnstileConfigured()).toBe(true);
  });
});

describe('verifyTurnstileToken', () => {
  beforeEach(() => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
  });

  it('accepts a token that Cloudflare confirms', async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ success: true }) });
    await expect(verifyTurnstileToken('token')).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends the secret without surrounding whitespace', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret\n');
    fetchMock.mockResolvedValue({ json: async () => ({ success: true }) });
    await verifyTurnstileToken('token');
    const body = fetchMock.mock.calls[0][1].body as URLSearchParams;
    expect(body.get('secret')).toBe('secret');
    expect(body.get('response')).toBe('token');
  });

  it('rejects a missing token without calling Cloudflare', async () => {
    await expect(verifyTurnstileToken(undefined)).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a token that Cloudflare refuses (expired or already used)', async () => {
    fetchMock.mockResolvedValue({ json: async () => ({ success: false, 'error-codes': ['timeout-or-duplicate'] }) });
    await expect(verifyTurnstileToken('token')).resolves.toBe(false);
  });

  it('fails closed in production when no secret is configured', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    vi.stubEnv('NODE_ENV', 'production');
    await expect(verifyTurnstileToken('token')).resolves.toBe(false);
  });

  it('allows submissions outside production when no secret is configured', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    vi.stubEnv('NODE_ENV', 'development');
    await expect(verifyTurnstileToken(undefined)).resolves.toBe(true);
  });
});
