import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authorize } from '@/lib/adminAuth';
import { logAdminAction } from '@/lib/auditLog';

const ALLOWED_STATUSES = ['received', 'reviewing', 'contact', 'selected', 'rejected'] as const;

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const auth = await authorize('speaker_applications:write');
  if (auth.response) return auth.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });

  const data: { status?: string; internalNotes?: string | null } = {};
  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !ALLOWED_STATUSES.includes(body.status as (typeof ALLOWED_STATUSES)[number])) {
      return NextResponse.json({ error: 'Statut invalide.' }, { status: 400 });
    }
    data.status = body.status;
  }
  if (body.internalNotes !== undefined) {
    if (typeof body.internalNotes !== 'string') return NextResponse.json({ error: 'Notes invalides.' }, { status: 400 });
    data.internalNotes = body.internalNotes.trim().slice(0, 5000) || null;
  }
  if (Object.keys(data).length === 0) return NextResponse.json({ error: 'Aucune modification.' }, { status: 400 });

  const before = await prisma.speakerApplication.findUnique({ where: { id: params.id }, select: { id: true, status: true } });
  if (!before) return NextResponse.json({ error: 'Candidature introuvable.' }, { status: 404 });
  const application = await prisma.speakerApplication.update({ where: { id: params.id }, data });
  await logAdminAction({
    userId: auth.user.id,
    action: data.status && data.status !== before.status ? 'status_change' : 'notes_update',
    resource: 'speaker_applications',
    resourceId: params.id,
    details: data.status ? `status=${data.status}` : 'internal notes updated',
  });
  return NextResponse.json(application);
}
