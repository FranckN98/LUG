import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const unauthorized = await requirePermission('dashboard:write');
  if (unauthorized) return unauthorized;

  const data = await req.json();
  const existing = await prisma.siteStat.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: 'KPI introuvable.' }, { status: 404 });
  if (existing.page === 'home') {
    const labels = {
      labelDe: data.labelDe ?? existing.labelDe,
      labelEn: data.labelEn ?? existing.labelEn,
      labelFr: data.labelFr ?? existing.labelFr,
    };
    if (!labels.labelDe.trim() || !labels.labelEn.trim() || !labels.labelFr.trim()) {
      return NextResponse.json({ error: 'Chaque KPI de l’accueil doit avoir un libellé dans les trois langues.' }, { status: 400 });
    }
  }
  const updateData: Record<string, unknown> = {};
  for (const key of ['page', 'labelDe', 'labelEn', 'labelFr', 'complementDe', 'complementEn', 'complementFr', 'icon', 'suffix', 'valueText', 'isActive']) {
    if (Object.prototype.hasOwnProperty.call(data, key)) updateData[key] = data[key];
  }
  if (Object.prototype.hasOwnProperty.call(data, 'valueNumber')) {
    const v = data.valueNumber;
    updateData.valueNumber = v === null || v === '' || v === undefined ? null : Number(v);
  }
  if (Object.prototype.hasOwnProperty.call(data, 'displayOrder')) {
    updateData.displayOrder = Number(data.displayOrder);
  }
  const stat = await prisma.siteStat.update({ where: { id: params.id }, data: updateData });
  return NextResponse.json(stat);
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const unauthorized = await requirePermission('dashboard:delete');
  if (unauthorized) return unauthorized;

  await prisma.siteStat.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
