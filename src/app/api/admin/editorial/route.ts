import { NextRequest, NextResponse } from 'next/server';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { join } from 'path';
import sanitizeHtml from 'sanitize-html';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';
import { getClientIp, rateLimit } from '@/lib/rateLimit';
import { generateEditorialDraft, isEditorialAiConfigured, type BlogDraftResult, type NewsletterDraftResult } from '@/lib/editorialAi';
import { normalizeBlogTranslations, pickLegacyMirror, type BlogTranslationsPayload } from '@/lib/blogTranslation';
import { normalizeCampaignTranslations, pickLegacyMirror as pickCampaignMirror, type CampaignTranslationInput } from '@/lib/newsletterCampaignI18n';

export const runtime = 'nodejs';
export const maxDuration = 300;

const MAX_TOPIC_LENGTH = 300;
const MAX_CONTEXT_LENGTH = 12_000;
const MAX_VISUAL_NOTES_LENGTH = 1_000;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL?.trim() || 'gpt-image-2.6-flare';

function clean(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function safeCtaUrl(value: unknown): string | null | undefined {
  const raw = clean(value, 2_000);
  if (!raw) return null;
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\') && !/[\u0000-\u001f]/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function makeImagePrompt(type: 'blog' | 'newsletter', topic: string, visualBrief: string, visualNotes: string): string {
  const destination = type === 'blog' ? 'a polished editorial blog cover' : 'a warm newsletter campaign hero image';
  return `Create ${destination} for Level Up in Germany, a community association in Germany. Topic: ${topic}. Visual direction: ${visualBrief || 'an optimistic, authentic community-focused editorial scene'}. Additional art direction: ${visualNotes || 'none'}. Use a contemporary, trustworthy editorial photography/illustration style, inclusive and natural, with a clear focal point and generous composition suitable for a wide web banner. Do not include any text, lettering, logo, watermark, UI, or fabricated facts. Avoid stereotypes.`;
}

async function generateImage(prompt: string): Promise<Buffer> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error('OPENAI_API_KEY est nécessaire pour générer les images.');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 150_000);
  try {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: IMAGE_MODEL,
        prompt,
        size: '1536x1024',
        quality: 'medium',
        output_format: 'webp',
        output_compression: 82,
        n: 1,
      }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null) as { error?: { message?: string } } | null;
      if (response.status === 401) throw new Error('La clé OpenAI pour les images est invalide.');
      if (response.status === 429) throw new Error('Limite ou crédit API atteint pour la génération d’images.');
      throw new Error(payload?.error?.message?.slice(0, 240) || `Le service d’images a répondu ${response.status}.`);
    }
    const payload = await response.json() as { data?: Array<{ b64_json?: string }> };
    const encoded = payload.data?.[0]?.b64_json;
    if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw new Error('Le service n’a pas renvoyé d’image valide.');
    const bytes = Buffer.from(encoded, 'base64');
    if (bytes.length < 16 || bytes.length > MAX_IMAGE_BYTES || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
      throw new Error('Le fichier image généré est invalide ou dépasse 10 Mo.');
    }
    return bytes;
  } finally {
    clearTimeout(timeout);
  }
}

async function storeImage(bytes: Buffer, label: string, altText: string) {
  const filename = `editorial-${label}-${crypto.randomUUID()}.webp`;
  let url: string;
  let localPath: string | null = null;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`media/${filename}`, bytes, { access: 'public', addRandomSuffix: false });
    url = blob.url;
  } else {
    const directory = join(process.cwd(), 'public', 'media');
    localPath = join(directory, filename);
    await mkdir(directory, { recursive: true });
    await writeFile(localPath, bytes, { flag: 'wx' });
    url = `/media/${filename}`;
  }

  try {
    const media = await prisma.media.create({
      data: { filename, url, altText, category: label === 'blog' ? 'blog' : 'general', size: bytes.length, mimeType: 'image/webp' },
      select: { id: true, url: true },
    });
    return media;
  } catch (error) {
    if (localPath) await unlink(localPath).catch(() => undefined);
    throw error;
  }
}

async function createBlogDraft(draft: BlogDraftResult, imageUrl: string | null) {
  const translationsInput: BlogTranslationsPayload = {
    fr: { ...draft.translations.fr, body: sanitizeHtml(draft.translations.fr.body, { allowedTags: [], allowedAttributes: {} }) },
    en: { ...draft.translations.en, body: sanitizeHtml(draft.translations.en.body, { allowedTags: [], allowedAttributes: {} }) },
    de: { ...draft.translations.de, body: sanitizeHtml(draft.translations.de.body, { allowedTags: [], allowedAttributes: {} }) },
  };
  const translations = normalizeBlogTranslations(translationsInput);
  const mirror = pickLegacyMirror(translations);
  if (!mirror) throw new Error('Le brouillon Blog généré ne contient aucun article exploitable.');

  return prisma.blogPost.create({
    data: {
      title: mirror.title,
      body: mirror.body,
      coverImage: imageUrl,
      author: 'Équipe Level Up in Germany',
      category: draft.category,
      published: false,
      translations: { create: translations },
    },
    select: { id: true, title: true, coverImage: true },
  });
}

async function createNewsletterDraft(draft: NewsletterDraftResult, imageUrl: string | null, ctaUrl: string | null) {
  const cleanBody = (bodyContent: string) => sanitizeHtml(bodyContent, {
    allowedTags: ['p', 'strong', 'em', 'ul', 'li', 'br'],
    allowedAttributes: {},
  });
  const translationsInput: Partial<Record<'fr' | 'en' | 'de', CampaignTranslationInput>> = {
    fr: { ...draft.translations.fr, bodyContent: cleanBody(draft.translations.fr.bodyContent) },
    en: { ...draft.translations.en, bodyContent: cleanBody(draft.translations.en.bodyContent) },
    de: { ...draft.translations.de, bodyContent: cleanBody(draft.translations.de.bodyContent) },
  };
  const translations = normalizeCampaignTranslations(translationsInput);
  const mirror = pickCampaignMirror(translations);
  if (!mirror) throw new Error('Le brouillon Newsletter généré ne contient aucun contenu exploitable.');

  return prisma.newsletterCampaign.create({
    data: {
      ...mirror,
      campaignImageUrl: imageUrl,
      ctaUrl,
      status: 'draft',
      isTemplate: false,
      showTravelBlock: true,
      translations: {
        create: translations.map((translation) => ({
          locale: translation.locale,
          subject: translation.subject,
          previewText: translation.previewText,
          titleText: translation.titleText,
          bodyContent: translation.bodyContent,
          ctaLabel: translation.ctaLabel,
          footerNote: translation.footerNote,
        })),
      },
    },
    select: { id: true, subject: true, campaignImageUrl: true },
  });
}

function recordWarning(warnings: string[], label: string, error: unknown): null {
  const details = error instanceof Error ? error.message : 'erreur du fournisseur';
  warnings.push(`${label} : ${details}`);
  return null;
}

export async function POST(request: NextRequest) {
  const blogUnauthorized = await requirePermission('blog:write');
  if (blogUnauthorized) return blogUnauthorized;
  const newsletterUnauthorized = await requirePermission('newsletter_campaigns:write');
  if (newsletterUnauthorized) return newsletterUnauthorized;
  const mediaUnauthorized = await requirePermission('media:write');
  if (mediaUnauthorized) return mediaUnauthorized;

  const limit = rateLimit({ key: 'editorial-combined', id: getClientIp(request), windowMs: 10 * 60_000, max: 3, blockMs: 10 * 60_000 });
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Trop de générations en peu de temps. Réessayez dans quelques minutes.' }, {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds) },
    });
  }

  if (!isEditorialAiConfigured()) {
    return NextResponse.json({ error: 'Configurez la clé API du fournisseur de rédaction (OpenAI ou Anthropic) côté serveur.' }, { status: 503 });
  }
  if (!process.env.OPENAI_API_KEY?.trim()) {
    return NextResponse.json({ error: 'OPENAI_API_KEY côté serveur est nécessaire pour la génération des deux images.' }, { status: 503 });
  }

  const rawBody = await request.text();
  if (rawBody.length > 100_000) return NextResponse.json({ error: 'La requête est trop volumineuse.' }, { status: 413 });
  const body = await (async () => {
    try { return JSON.parse(rawBody) as Record<string, unknown>; } catch { return null; }
  })();
  if (!body) return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });
  const topic = clean(body.topic, MAX_TOPIC_LENGTH);
  if (!topic) return NextResponse.json({ error: 'Indiquez un axe éditorial.' }, { status: 400 });
  if (body.context !== undefined && typeof body.context !== 'string') {
    return NextResponse.json({ error: 'Les notes et sources doivent être du texte.' }, { status: 400 });
  }
  if (body.visualNotes !== undefined && typeof body.visualNotes !== 'string') {
    return NextResponse.json({ error: 'Les indications visuelles doivent être du texte.' }, { status: 400 });
  }
  const ctaUrl = safeCtaUrl(body.ctaUrl);
  if (ctaUrl === undefined) return NextResponse.json({ error: 'L’URL CTA doit être une URL HTTP(S) ou un chemin interne commençant par /.' }, { status: 400 });

  const context = clean(body.context, MAX_CONTEXT_LENGTH);
  const visualNotes = clean(body.visualNotes, MAX_VISUAL_NOTES_LENGTH);
  const category = clean(body.category, 80);

  try {
    const [blogDraft, newsletterDraft] = await Promise.all([
      generateEditorialDraft({ type: 'blog', topic, context, category, visualNotes }) as Promise<BlogDraftResult>,
      generateEditorialDraft({ type: 'newsletter', topic, context, ctaUrl: ctaUrl ?? '', visualNotes }) as Promise<NewsletterDraftResult>,
    ]);
    const warnings: string[] = [];

    const [blogImageResult, newsletterImageResult] = await Promise.allSettled([
      generateImage(makeImagePrompt('blog', topic, blogDraft.visualBrief, visualNotes)),
      generateImage(makeImagePrompt('newsletter', topic, newsletterDraft.visualBrief, visualNotes)),
    ]);
    const [blogMedia, newsletterMedia] = await Promise.all([
      blogImageResult.status === 'fulfilled'
        ? storeImage(blogImageResult.value, 'blog', `Visuel éditorial pour ${blogDraft.translations.fr.title}`).catch((error) => recordWarning(warnings, 'Image Blog non enregistrée', error))
        : Promise.resolve(recordWarning(warnings, 'Image Blog non générée', blogImageResult.reason)),
      newsletterImageResult.status === 'fulfilled'
        ? storeImage(newsletterImageResult.value, 'newsletter', `Visuel newsletter pour ${newsletterDraft.translations.fr.titleText || topic}`).catch((error) => recordWarning(warnings, 'Image Newsletter non enregistrée', error))
        : Promise.resolve(recordWarning(warnings, 'Image Newsletter non générée', newsletterImageResult.reason)),
    ]);

    const [blogResult, newsletterResult] = await Promise.allSettled([
      createBlogDraft(blogDraft, blogMedia?.url ?? null),
      createNewsletterDraft(newsletterDraft, newsletterMedia?.url ?? null, ctaUrl ?? null),
    ]);
    const drafts: Record<string, unknown> = {};
    if (blogResult.status === 'fulfilled') {
      drafts.blog = {
        id: blogResult.value.id,
        title: blogResult.value.title,
        url: `/admin/blog/edit/${blogResult.value.id}`,
        imageUrl: blogResult.value.coverImage,
        published: false,
      };
    } else {
      warnings.push(`Brouillon Blog non enregistré : ${blogResult.reason instanceof Error ? blogResult.reason.message : 'erreur de base de données'}`);
    }
    if (newsletterResult.status === 'fulfilled') {
      drafts.newsletter = {
        id: newsletterResult.value.id,
        subject: newsletterResult.value.subject,
        url: '/admin/newsletter',
        imageUrl: newsletterResult.value.campaignImageUrl,
        status: 'draft',
      };
    } else {
      warnings.push(`Brouillon Newsletter non enregistré : ${newsletterResult.reason instanceof Error ? newsletterResult.reason.message : 'erreur de base de données'}`);
    }

    if (!Object.keys(drafts).length) {
      return NextResponse.json({ error: 'Les contenus ont été générés, mais aucun brouillon n’a pu être enregistré.', warnings }, { status: 500 });
    }
    return NextResponse.json({ drafts, warnings }, { status: Object.keys(drafts).length === 2 ? 201 : 207 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'La génération éditoriale a échoué.';
    console.error('[editorial] Generation failed:', message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}