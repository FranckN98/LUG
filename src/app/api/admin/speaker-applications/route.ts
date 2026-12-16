import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';

export async function GET() {
  const denied = await requirePermission('speaker_applications:read');
  if (denied) return denied;
  const applications = await prisma.speakerApplication.findMany({
    orderBy: { createdAt: 'desc' },
    take: 1000,
  });
  return NextResponse.json(applications);
}
