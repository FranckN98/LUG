import { NextRequest, NextResponse } from 'next/server';
import { generateEditorialDraft, isEditorialAiConfigured, type EditorialAiInput } from '@/lib/editorialAi';
import { requirePermission } from '@/lib/adminAuth';
import { getClientIp, rateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const maxDuration = 120;

const MAX_TOPIC_LENGTH = 300;
const MAX_CONTEXT_LENGTH = 12_000;
const MAX_VISUAL_NOTES_LENGTH = 1_000;

function clean(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  return value.trim().slice(0, maxLength);
}

export async function POST(req: NextRequest) {
  const authenticated = await requirePermission(['blog:write', 'newsletter_campaigns:write']);
  if (authenticated) return authenticated;

  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'JSON invalide.' }, { status: 400 });

  const type = body.type;
  if (type !== 'blog' && type !== 'newsletter') {
    return NextResponse.json({ error: 'Type de brouillon inconnu.' }, { status: 400 });
  }
  const unauthorized = await requirePermission(type === 'blog' ? 'blog:write' : 'newsletter_campaigns:write');
  if (unauthorized) return unauthorized;

  const ip = getClientIp(req);
  const limit = rateLimit({ key: 'editorial-ai', id: ip, windowMs: 10 * 60_000, max: 8, blockMs: 10 * 60_000 });
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Trop de générations en peu de temps. Réessayez dans quelques minutes.' }, {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds) },
    });
  }

  if (!isEditorialAiConfigured()) {
    return NextResponse.json({
      error: 'Génération IA non configurée : ajoutez une clé API serveur (OpenAI ou Anthropic). Un abonnement ChatGPT/Claude seul ne suffit pas pour l’API.',
    }, { status: 503 });
  }

  const topic = clean(body.topic, MAX_TOPIC_LENGTH);
  const context = clean(body.context, MAX_CONTEXT_LENGTH);
  const visualNotes = clean(body.visualNotes, MAX_VISUAL_NOTES_LENGTH) ?? '';
  if (!topic) return NextResponse.json({ error: 'Indiquez le sujet du brouillon.' }, { status: 400 });
  if ((body.context !== undefined && body.context !== null) && typeof body.context !== 'string') {
    return NextResponse.json({ error: 'Les notes doivent être du texte.' }, { status: 400 });
  }

  let input: EditorialAiInput;
  if (type === 'blog') {
    input = {
      type,
      topic,
      context: context ?? '',
      category: clean(body.category, 80) ?? '',
      visualNotes,
    };
  } else {
    input = {
      type,
      topic,
      context: context ?? '',
      ctaUrl: clean(body.ctaUrl, 2_000) ?? '',
      visualNotes,
    };
  }

  try {
    const draft = await generateEditorialDraft(input);
    return NextResponse.json(draft);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'La génération a échoué.';
    console.error('[content-assistant] Generation failed:', message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
