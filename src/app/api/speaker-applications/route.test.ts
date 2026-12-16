import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const prismaMock = vi.hoisted(() => ({
  speakerApplication: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  newsletterSubscriber: { create: vi.fn() },
}));
vi.mock('@/lib/prisma', () => ({ prisma: prismaMock }));

import { POST } from './route';

const fetchMock = vi.fn();
const SECURITY_ERROR = 'La vérification de sécurité a échoué. Veuillez réessayer.';
const STORED = {
  id: 'app-1', submissionKey: 'key-1', firstName: 'Ada', email: 'ada@example.com',
  talkTitle: 'Leading in Germany', theme: 'career', confirmationEmailSent: false,
};

let requestCounter = 0;

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    firstName: 'Ada', lastName: 'Lovelace', email: 'Ada@Example.com', role: 'Engineer', organization: '',
    theme: 'career', talkTitle: 'Leading in Germany',
    talkSummary: Array.from({ length: 120 }, () => 'word').join(' '),
    languages: ['en'], linkedinUrl: '', cvUrl: '', relatedContentUrl: '',
    privacyAcknowledged: true, newsletterOptIn: false, locale: 'en', submissionKey: 'key-1', website: '',
    ...overrides,
  };
}

function post(body: unknown) {
  requestCounter += 1;
  return POST(new NextRequest('http://localhost/api/speaker-applications', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${requestCounter}` },
    body: JSON.stringify(body),
  }));
}

beforeEach(() => {
  vi.stubEnv('TURNSTILE_SECRET_KEY', '');
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '');
  vi.stubEnv('RESEND_API_KEY', '');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  prismaMock.speakerApplication.findUnique.mockReset().mockResolvedValue(null);
  prismaMock.speakerApplication.create.mockReset().mockResolvedValue(STORED);
  prismaMock.speakerApplication.update.mockReset().mockResolvedValue(STORED);
  prismaMock.newsletterSubscriber.create.mockReset().mockResolvedValue({});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('POST /api/speaker-applications', () => {
  it('stores an application in production when Turnstile is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const response = await post(validPayload());
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ ok: true, stored: true });
    expect(prismaMock.speakerApplication.create).toHaveBeenCalledTimes(1);
  });

  it('accepts an application without LinkedIn or CV links', async () => {
    const response = await post(validPayload());
    expect(response.status).toBe(201);
    const { data } = prismaMock.speakerApplication.create.mock.calls[0][0];
    expect(data).toMatchObject({ linkedinUrl: null, cvUrl: null, relatedContentUrl: null, organization: null, email: 'ada@example.com' });
  });

  it('rejects a missing security token when Turnstile is configured', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'site');
    const response = await post(validPayload());
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe(SECURITY_ERROR);
    expect(prismaMock.speakerApplication.create).not.toHaveBeenCalled();
  });

  it('accepts a token that Cloudflare confirms', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret\n');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'site');
    fetchMock.mockResolvedValue({ json: async () => ({ success: true }) });
    const response = await post(validPayload({ turnstileToken: 'good-token' }));
    expect(response.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
  });

  it('rejects a token that Cloudflare refuses', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'site');
    fetchMock.mockResolvedValue({ json: async () => ({ success: false, 'error-codes': ['timeout-or-duplicate'] }) });
    const response = await post(validPayload({ turnstileToken: 'used-token' }));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe(SECURITY_ERROR);
    expect(prismaMock.speakerApplication.create).not.toHaveBeenCalled();
  });

  it('answers with a clean 400 when Cloudflare cannot be reached', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'site');
    fetchMock.mockRejectedValue(new Error('network down'));
    const response = await post(validPayload({ turnstileToken: 'token' }));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe(SECURITY_ERROR);
  });

  it.each([
    ['a LinkedIn link on another domain', { linkedinUrl: 'https://example.com/in/ada' }],
    ['a non-HTTPS CV link', { cvUrl: 'http://example.com/cv.pdf' }],
    ['a talk summary below 100 words', { talkSummary: 'too short' }],
    ['a talk summary above 200 words', { talkSummary: Array.from({ length: 201 }, () => 'word').join(' ') }],
    ['no language', { languages: [] }],
    ['an unknown theme', { theme: 'other' }],
    ['a missing privacy acknowledgement', { privacyAcknowledged: false }],
    ['an invalid email address', { email: 'not-an-email' }],
  ])('rejects %s', async (_label, overrides) => {
    const response = await post(validPayload(overrides));
    expect(response.status).toBe(400);
    expect(prismaMock.speakerApplication.create).not.toHaveBeenCalled();
  });

  it('accepts a valid LinkedIn profile and CV link', async () => {
    const response = await post(validPayload({ linkedinUrl: 'https://www.linkedin.com/in/ada', cvUrl: 'https://example.com/cv.pdf' }));
    expect(response.status).toBe(201);
  });

  it('ignores honeypot submissions without storing them', async () => {
    const response = await post(validPayload({ website: 'https://spam.example' }));
    expect(await response.json()).toMatchObject({ ok: true, stored: false });
    expect(prismaMock.speakerApplication.create).not.toHaveBeenCalled();
  });

  it('returns the existing application for a repeated submission key', async () => {
    prismaMock.speakerApplication.findUnique.mockResolvedValue({ ...STORED, confirmationEmailSent: true });
    const response = await post(validPayload());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, stored: true, duplicate: true, emailSent: true });
    expect(prismaMock.speakerApplication.create).not.toHaveBeenCalled();
  });

  it('reports a storage failure as a retryable 500 without leaking details', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    prismaMock.speakerApplication.create.mockRejectedValue(new Error('relation "speaker_applications" does not exist'));
    const response = await post(validPayload());
    expect(response.status).toBe(500);
    const { error } = await response.json();
    expect(error).toContain('n’a pas pu être enregistrée');
    expect(error).not.toContain('speaker_applications');
  });

  it('subscribes the applicant to the newsletter only when they opt in', async () => {
    await post(validPayload({ newsletterOptIn: true }));
    expect(prismaMock.newsletterSubscriber.create).toHaveBeenCalledTimes(1);
    prismaMock.newsletterSubscriber.create.mockClear();
    await post(validPayload({ submissionKey: 'key-2' }));
    expect(prismaMock.newsletterSubscriber.create).not.toHaveBeenCalled();
  });

  it('still confirms the application when the newsletter subscription fails', async () => {
    prismaMock.newsletterSubscriber.create.mockRejectedValue(new Error('already subscribed'));
    const response = await post(validPayload({ newsletterOptIn: true }));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ stored: true });
  });

  it('marks the confirmation email as sent after Resend accepts it', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test');
    fetchMock.mockResolvedValue({ ok: true });
    const response = await post(validPayload());
    expect(await response.json()).toMatchObject({ stored: true, emailSent: true });
    expect(prismaMock.speakerApplication.update).toHaveBeenCalledWith({ where: { id: 'app-1' }, data: { confirmationEmailSent: true } });
  });

  it('keeps the application and reports emailSent=false when the email provider fails', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test');
    fetchMock.mockRejectedValue(new Error('resend down'));
    const response = await post(validPayload());
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ stored: true, emailSent: false });
  });
});
