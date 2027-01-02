import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';

const LOCALES = ['de', 'en', 'fr'] as const;
const CONTENT_FIELDS = [
  'title',
  'heroWatermark',
  'heroEyebrow',
  'heroLead',
  'allCategoriesLabel',
  'teamFilterLabel',
  'storyHeading',
  'storyWatermark',
  'storyLeftFirst',
  'storyLeftSecond',
  'storyHighlight',
  'storyRightFirst',
  'storyRightSecond',
  'visionHeading',
  'visionLead',
  'visionEmphasisOne',
  'visionMiddle',
  'visionEmphasisTwo',
  'visionEnding',
  'visionStatement',
  'visionTagline',
  'ctaEyebrow',
  'ctaHeading',
  'ctaContactLabel',
  'ctaMembershipLabel',
] as const;

type ContentField = (typeof CONTENT_FIELDS)[number];

export async function PUT(req: Request) {
  const unauthorized = await requirePermission('team:write');
  if (unauthorized) return unauthorized;

  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.locale !== 'string' || !LOCALES.includes(body.locale as (typeof LOCALES)[number])) {
    return NextResponse.json({ error: 'A supported locale is required.' }, { status: 400 });
  }

  const content = {} as Record<ContentField, string>;
  for (const field of CONTENT_FIELDS) {
    if (typeof body[field] !== 'string' || body[field].length > 10000) {
      return NextResponse.json({ error: `Invalid value for ${field}.` }, { status: 400 });
    }
    content[field] = body[field];
  }

  const locale = body.locale as (typeof LOCALES)[number];
  const saved = await prisma.whoWeAreContent.upsert({
    where: { locale },
    create: { locale, ...content },
    update: content,
  });

  for (const supportedLocale of LOCALES) {
    revalidatePath(`/${supportedLocale}/who-we-are`);
  }

  return NextResponse.json(saved);
}
