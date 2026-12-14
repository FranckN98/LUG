import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { randomUUID } from 'crypto';
import { parseNameFromEmail } from '@/lib/emailName';
import { requirePermission } from '@/lib/adminAuth';
import { normalizeTagsInput, parseTags, serializeTags } from '@/lib/newsletterTags';

export async function GET(req: NextRequest) {
  const unauthorized = await requirePermission('newsletter_subscribers:read');
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get('search')?.trim() || '';
  const statusFilter = searchParams.get('status') || '';
  const tagFilter = searchParams.get('tag')?.trim() || '';

  const where: Record<string, unknown> = {};
  if (statusFilter) where.status = statusFilter;
  if (tagFilter) where.tags = { contains: tagFilter };
  if (search) {
    where.OR = [
      { email: { contains: search } },
      { name: { contains: search } },
      { firstName: { contains: search } },
      { lastName: { contains: search } },
      { city: { contains: search } },
    ];
  }

  const subscribers = await prisma.newsletterSubscriber.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      name: true,
      firstName: true,
      lastName: true,
      address: true,
      city: true,
      status: true,
      source: true,
      tags: true,
      createdAt: true,
    },
  });

  return NextResponse.json(
    subscribers.map((s) => ({ ...s, tags: parseTags(s.tags) })),
  );
}

export async function POST(req: NextRequest) {
  const unauthorized = await requirePermission('newsletter_subscribers:write');
  if (unauthorized) return unauthorized;

  const body = await req.json();
  const { email, firstName, lastName, address, city, source = 'admin', tags } = body;

  if (!email || typeof email !== 'string') {
    return NextResponse.json({ error: 'Email requis' }, { status: 400 });
  }

  const emailLower = email.toLowerCase().trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(emailLower)) {
    return NextResponse.json({ error: 'Adresse email invalide' }, { status: 400 });
  }

  const parsedName = parseNameFromEmail(emailLower);
  const resolvedFirstName = firstName?.trim() || parsedName.firstName;
  const resolvedLastName = lastName?.trim() || parsedName.lastName;

  const existing = await prisma.newsletterSubscriber.findUnique({ where: { email: emailLower } });
  if (existing) {
    return NextResponse.json({ error: 'Cet email est déjà inscrit' }, { status: 409 });
  }

  const fullName = [resolvedFirstName, resolvedLastName].filter(Boolean).join(' ') || null;

  const subscriber = await prisma.newsletterSubscriber.create({
    data: {
      email: emailLower,
      firstName: resolvedFirstName,
      lastName: resolvedLastName,
      address: address?.trim() || null,
      city: city?.trim() || null,
      name: fullName,
      source,
      consent: true,
      status: 'active',
      unsubscribeToken: randomUUID(),
      tags: serializeTags(normalizeTagsInput(tags)) ?? 'levelup_event',
    },
  });

  return NextResponse.json({ ...subscriber, tags: parseTags(subscriber.tags) }, { status: 201 });
}
