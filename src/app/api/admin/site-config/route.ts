import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';

export async function GET() {
  const unauthorized = await requirePermission('homepage:read');
  if (unauthorized) return unauthorized;

  const config = await prisma.siteConfig.findUnique({ where: { id: 'singleton' } });
  return NextResponse.json(config ?? { id: 'singleton' });
}

export async function PATCH(req: Request) {
  const unauthorized = await requirePermission('homepage:write');
  if (unauthorized) return unauthorized;

  const body = await req.json();
  const christmasThemeEnabled = body.christmasThemeEnabled ?? true;
  if (typeof christmasThemeEnabled !== 'boolean') {
    return NextResponse.json({ error: 'christmasThemeEnabled doit être un booléen.' }, { status: 400 });
  }

  const data = {
    christmasThemeEnabled,
    headerLogoUrl: body.headerLogoUrl ?? null,
    headerJoinLabelFr: body.headerJoinLabelFr ?? null,
    headerJoinLabelDe: body.headerJoinLabelDe ?? null,
    headerJoinLabelEn: body.headerJoinLabelEn ?? null,
    headerJoinLink: body.headerJoinLink ?? null,
    headerJoinOpenInNewTab: !!body.headerJoinOpenInNewTab,
    headerJoinColorVariant: body.headerJoinColorVariant ?? 'red',
    headerSponsorLabelFr: body.headerSponsorLabelFr ?? null,
    headerSponsorLabelDe: body.headerSponsorLabelDe ?? null,
    headerSponsorLabelEn: body.headerSponsorLabelEn ?? null,
    headerSponsorLink: body.headerSponsorLink ?? null,
    headerSponsorOpenInNewTab: !!body.headerSponsorOpenInNewTab,
    headerSponsorColorVariant: body.headerSponsorColorVariant ?? 'yellow',
    membershipHeroHeadingFr: body.membershipHeroHeadingFr ?? null,
    membershipHeroHeadingDe: body.membershipHeroHeadingDe ?? null,
    membershipHeroHeadingEn: body.membershipHeroHeadingEn ?? null,
    membershipHeroSubFr: body.membershipHeroSubFr ?? null,
    membershipHeroSubDe: body.membershipHeroSubDe ?? null,
    membershipHeroSubEn: body.membershipHeroSubEn ?? null,
    membershipHeroBgUrl: body.membershipHeroBgUrl ?? null,
  };

  const saved = await prisma.siteConfig.upsert({
    where: { id: 'singleton' },
    update: data,
    create: {
      id: 'singleton',
      ...data,
    },
  });

  return NextResponse.json(saved);
}
