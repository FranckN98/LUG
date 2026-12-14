import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';

const LOCALES = ['de', 'en', 'fr'] as const;
const TEXT_FIELDS = [
  'titleDe', 'titleEn', 'titleFr',
  'subtitleDe', 'subtitleEn', 'subtitleFr',
  'descriptionDe', 'descriptionEn', 'descriptionFr',
  'altTextDe', 'altTextEn', 'altTextFr', 'imageUrl',
] as const;

export async function GET() {
  const unauthorized = await requirePermission('homepage:read');
  if (unauthorized) return unauthorized;

  const [sections, cards] = await Promise.all([
    prisma.homeFormatsContent.findMany(),
    prisma.homeFormatCard.findMany({ orderBy: { slot: 'asc' } }),
  ]);
  return NextResponse.json({ sections, cards });
}

export async function PUT(request: Request) {
  const unauthorized = await requirePermission('homepage:write');
  if (unauthorized) return unauthorized;

  let body: {
    sections?: Record<string, { title?: unknown; subtitle?: unknown }>;
    cards?: Array<Record<string, unknown>>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Requête JSON invalide.' }, { status: 400 });
  }

  if (!body.sections || !body.cards || body.cards.length !== 3) {
    return NextResponse.json({ error: 'Les trois langues et les trois cartes sont requises.' }, { status: 400 });
  }
  for (const locale of LOCALES) {
    const section = body.sections[locale];
    if (!section || typeof section.title !== 'string' || typeof section.subtitle !== 'string') {
      return NextResponse.json({ error: `Contenu de section invalide (${locale}).` }, { status: 400 });
    }
  }

  let cards: Array<Record<string, unknown> & { slot: number; focalPointX: number; focalPointY: number }>;
  try {
    cards = body.cards.map((card, index) => {
      const slot = Number(card.slot);
      if (slot !== index || !Number.isInteger(slot)) throw new Error('Les cartes doivent utiliser les emplacements 0, 1 et 2.');
      for (const field of TEXT_FIELDS) {
        if (typeof card[field] !== 'string' || (card[field] as string).length > 10000) {
          throw new Error(`Champ de carte invalide : ${field}.`);
        }
      }
      const focalPointX = Number(card.focalPointX);
      const focalPointY = Number(card.focalPointY);
      if (!Number.isInteger(focalPointX) || focalPointX < 0 || focalPointX > 100 || !Number.isInteger(focalPointY) || focalPointY < 0 || focalPointY > 100) {
        throw new Error('Le point focal doit être compris entre 0 et 100.');
      }
      return {
        slot,
        titleDe: card.titleDe as string,
        titleEn: card.titleEn as string,
        titleFr: card.titleFr as string,
        subtitleDe: card.subtitleDe as string,
        subtitleEn: card.subtitleEn as string,
        subtitleFr: card.subtitleFr as string,
        descriptionDe: card.descriptionDe as string,
        descriptionEn: card.descriptionEn as string,
        descriptionFr: card.descriptionFr as string,
        imageUrl: card.imageUrl as string,
        focalPointX,
        focalPointY,
        altTextDe: card.altTextDe as string,
        altTextEn: card.altTextEn as string,
        altTextFr: card.altTextFr as string,
      };
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Données invalides.' }, { status: 400 });
  }

  try {
    await prisma.$transaction([
      ...LOCALES.map((locale) => prisma.homeFormatsContent.upsert({
        where: { locale },
        create: { locale, title: body.sections![locale].title as string, subtitle: body.sections![locale].subtitle as string },
        update: { title: body.sections![locale].title as string, subtitle: body.sections![locale].subtitle as string },
      })),
      ...cards.map((card) => prisma.homeFormatCard.upsert({
        where: { slot: card.slot },
        create: card as never,
        update: card as never,
      })),
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Enregistrement impossible.';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  for (const locale of LOCALES) revalidatePath(`/${locale}`);
  return NextResponse.json({ ok: true });
}
