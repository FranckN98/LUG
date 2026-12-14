import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ensureDefaultStats } from '@/lib/siteStats';
import { requirePermission } from '@/lib/adminAuth';

export async function GET(req: NextRequest) {
  const unauthorized = await requirePermission('dashboard:read');
  if (unauthorized) return unauthorized;

  const url = new URL(req.url);
  const page = url.searchParams.get('page');
  await ensureDefaultStats();
  const stats = await prisma.siteStat.findMany({
    where: page ? { page } : undefined,
    orderBy: [{ page: 'asc' }, { displayOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return NextResponse.json(stats);
}

export async function POST(req: NextRequest) {
  const unauthorized = await requirePermission('dashboard:write');
  if (unauthorized) return unauthorized;

  const body = await req.json();
  const {
    page,
    labelDe,
    labelEn,
    labelFr,
    complementDe,
    complementEn,
    complementFr,
    icon,
    valueNumber,
    suffix,
    valueText,
    displayOrder,
    isActive,
  } = body ?? {};

  if (!page || (page !== 'home' && page !== 'blog')) {
    return NextResponse.json({ error: 'Page invalide (home|blog).' }, { status: 400 });
  }
  if (!labelEn?.trim() || (page === 'home' && (!labelFr?.trim() || !labelDe?.trim()))) {
    return NextResponse.json({ error: 'Chaque KPI de l’accueil doit avoir un libellé dans les trois langues.' }, { status: 400 });
  }

  const stat = await prisma.siteStat.create({
    data: {
      page,
      labelDe: labelDe ?? labelEn,
      labelEn,
      labelFr: labelFr ?? labelEn,
      complementDe: complementDe ?? null,
      complementEn: complementEn ?? null,
      complementFr: complementFr ?? null,
      icon: icon ?? null,
      valueNumber: typeof valueNumber === 'number' ? valueNumber : (valueNumber ? Number(valueNumber) : null),
      suffix: suffix ?? '',
      valueText: valueText ?? null,
      displayOrder: typeof displayOrder === 'number' ? displayOrder : 0,
      isActive: isActive ?? true,
    },
  });
  return NextResponse.json(stat, { status: 201 });
}
