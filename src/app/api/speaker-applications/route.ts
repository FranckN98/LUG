import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/prisma';
import { getClientIp, rateLimit } from '@/lib/rateLimit';
import { verifyTurnstileToken, isTurnstileConfigured } from '@/lib/turnstile';

const THEMES = ['career', 'entrepreneurship', 'healthcare'] as const;
const LANGUAGES = ['en', 'fr', 'de'] as const;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const THEME_LABEL: Record<(typeof THEMES)[number], string> = {
  career: 'Career Development',
  entrepreneurship: 'Entrepreneurship & Business',
  healthcare: 'Health Care Excellence',
};

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function isHttpsUrl(value: string): boolean {
  if (!value) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}

async function sendConfirmation(application: {
  email: string; firstName: string; talkTitle: string; theme: string;
}, submissionKey: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return false;
  const from = process.env.NEWSLETTER_FROM_EMAIL?.trim()
    || process.env.FORMS_FROM_EMAIL?.trim()
    || 'Level Up in Germany <info@levelupingermany.com>';
  const theme = THEME_LABEL[application.theme as keyof typeof THEME_LABEL] ?? application.theme;
  const firstName = escapeHtml(application.firstName);
  const talkTitle = escapeHtml(application.talkTitle);
  const themeLabel = escapeHtml(theme);
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.65;color:#1b1b1b;max-width:620px;margin:0 auto;padding:32px">
      <div style="border-bottom:4px solid #e6a900;padding-bottom:18px;margin-bottom:26px"><strong style="font-size:20px;color:#8b1028">LEVEL UP IN GERMANY</strong></div>
      <p>Bonjour ${firstName},</p>
      <p>Merci d’avoir proposé une intervention pour <strong>Level Up in Germany</strong> !</p>
      <p>Nous avons bien reçu votre candidature autour du sujet <strong>« ${talkTitle} »</strong>, dans la catégorie <strong>${themeLabel}</strong>.</p>
      <p>Notre équipe va prendre le temps d’étudier votre proposition et sa place dans le programme. Nous reviendrons vers vous prochainement pour vous informer de la suite. Cette confirmation de réception ne vaut pas encore sélection.</p>
      <p>Merci de vouloir partager votre expérience et contribuer à faire avancer notre communauté.</p>
      <p>À bientôt,<br><strong>L’équipe Level Up in Germany</strong></p>
      <p><a href="mailto:info@levelupingermany.com">info@levelupingermany.com</a><br><a href="https://www.levelupingermany.com">www.levelupingermany.com</a></p>
    </div>`;
  const plainText = `Bonjour ${application.firstName},\n\nMerci d’avoir proposé une intervention pour Level Up in Germany !\n\nNous avons bien reçu votre candidature autour du sujet « ${application.talkTitle} », dans la catégorie ${theme}.\n\nNotre équipe va prendre le temps d’étudier votre proposition et sa place dans le programme. Nous reviendrons vers vous prochainement pour vous informer de la suite. Cette confirmation de réception ne vaut pas encore sélection.\n\nMerci de vouloir partager votre expérience et contribuer à faire avancer notre communauté.\n\nÀ bientôt,\nL’équipe Level Up in Germany\ninfo@levelupingermany.com\nhttps://www.levelupingermany.com`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `speaker-application-${submissionKey}`,
    },
    body: JSON.stringify({
      from,
      to: [application.email],
      subject: 'Votre candidature Speaker — Level Up in Germany',
      html,
      text: plainText,
    }),
  });
  return response.ok;
}

async function ensureConfirmationEmail(application: {
  id: string;
  submissionKey: string;
  email: string;
  firstName: string;
  talkTitle: string;
  theme: string;
  confirmationEmailSent: boolean;
}): Promise<boolean> {
  if (application.confirmationEmailSent) return true;
  try {
    const sent = await sendConfirmation(application, application.submissionKey);
    if (sent) await prisma.speakerApplication.update({ where: { id: application.id }, data: { confirmationEmailSent: true } });
    return sent;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const limit = rateLimit({ key: 'speaker-application', id: getClientIp(request), windowMs: 60 * 60 * 1000, max: 5 });
  if (!limit.allowed) return NextResponse.json({ error: 'Trop de tentatives. Veuillez réessayer un peu plus tard.' }, { status: 429 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
  if (text(body.website, 200)) return NextResponse.json({ ok: true, stored: false, emailSent: false });
  if (isTurnstileConfigured()) {
    const token = typeof body.turnstileToken === 'string' ? body.turnstileToken : undefined;
    const captchaOk = await verifyTurnstileToken(token).catch(() => false);
    if (!captchaOk) {
      return NextResponse.json({ error: 'La vérification de sécurité a échoué. Veuillez réessayer.' }, { status: 400 });
    }
  }

  const firstName = text(body.firstName, 100);
  const lastName = text(body.lastName, 100);
  const email = text(body.email, 254).toLowerCase();
  const role = text(body.role, 160);
  const organization = text(body.organization, 180);
  const theme = text(body.theme, 40);
  const talkTitle = text(body.talkTitle, 180);
  const talkSummary = text(body.talkSummary, 3000);
  const languages = Array.isArray(body.languages)
    ? Array.from(new Set<string>(body.languages.filter((language: unknown) => typeof language === 'string' && LANGUAGES.includes(language as (typeof LANGUAGES)[number])) as string[]))
    : [];
  const linkedinUrl = text(body.linkedinUrl, 500);
  const cvUrl = text(body.cvUrl, 500);
  const relatedContentUrl = text(body.relatedContentUrl, 500);
  const privacyAcknowledged = body.privacyAcknowledged === true;
  const newsletterOptIn = body.newsletterOptIn === true;
  const locale = ['en', 'fr', 'de'].includes(body.locale) ? body.locale : 'en';
  const submissionKey = text(body.submissionKey, 80);

  const words = talkSummary.split(/\s+/).filter(Boolean).length;
  const linkedinHostValid = !linkedinUrl || (() => {
    try {
      const hostname = new URL(linkedinUrl).hostname.toLowerCase();
      return hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com');
    } catch { return false; }
  })();
  if (!firstName || !lastName || !EMAIL_REGEX.test(email) || !role || !THEMES.includes(theme as (typeof THEMES)[number])
    || !talkTitle || words < 100 || words > 200 || languages.length === 0
    || !linkedinHostValid
    || !isHttpsUrl(linkedinUrl) || !isHttpsUrl(cvUrl) || !isHttpsUrl(relatedContentUrl)
    || !privacyAcknowledged || !submissionKey) {
    return NextResponse.json({ error: 'Certaines informations sont manquantes ou invalides. Vérifiez le formulaire et réessayez.' }, { status: 400 });
  }

  const existing = await prisma.speakerApplication.findUnique({ where: { submissionKey } });
  if (existing) {
    const emailSent = await ensureConfirmationEmail(existing);
    return NextResponse.json({ ok: true, stored: true, emailSent, duplicate: true });
  }

  let application;
  try {
    application = await prisma.speakerApplication.create({
      data: {
        submissionKey, firstName, lastName, email, role,
        organization: organization || null, theme, talkTitle, talkSummary, languages,
        linkedinUrl: linkedinUrl || null, cvUrl: cvUrl || null, relatedContentUrl: relatedContentUrl || null,
        privacyAcknowledged, newsletterOptIn, locale,
      },
      select: { id: true, submissionKey: true, firstName: true, email: true, talkTitle: true, theme: true, confirmationEmailSent: true },
    });
  } catch (error) {
    const duplicate = await prisma.speakerApplication.findUnique({ where: { submissionKey } }).catch(() => null);
    if (duplicate) {
      const emailSent = await ensureConfirmationEmail(duplicate);
      return NextResponse.json({ ok: true, stored: true, emailSent, duplicate: true });
    }
    console.error('[speaker-applications] Could not store an application', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Votre candidature n’a pas pu être enregistrée. Veuillez réessayer.' }, { status: 500 });
  }

  if (newsletterOptIn) {
    try {
      await prisma.newsletterSubscriber.create({
        data: {
          email, firstName, lastName, name: `${firstName} ${lastName}`,
          source: 'speaker_application', consent: true, status: 'active',
          unsubscribeToken: randomUUID(), locale,
        },
      });
    } catch {
      // Do not change an existing subscriber's status or preferences.
    }
  }

  const emailSent = await ensureConfirmationEmail(application);

  return NextResponse.json({ ok: true, stored: true, emailSent }, { status: 201 });
}
