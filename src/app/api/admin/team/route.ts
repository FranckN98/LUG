import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';
import { revalidatePath } from 'next/cache';

// GET /api/admin/team — returns all stored team member records
export async function GET() {
  const unauthorized = await requirePermission('team:read');
  if (unauthorized) return unauthorized;

  const members = await prisma.teamMember.findMany({ include: { categories: { select: { id: true } } } });
  return NextResponse.json(members.map((member) => ({
    ...member,
    categoryIds: member.categories.map((category) => category.id),
  })));
}

// POST /api/admin/team — upsert a team member by name
export async function POST(req: Request) {
  const unauthorized = await requirePermission('team:write');
  if (unauthorized) return unauthorized;

  const body = await req.json();
  const { name, roleDe, roleEn, roleFr, bioDe, bioEn, bioFr, linkedin, imageUrl, categoryIds, sortOrder } = body as {
    name: string;
    roleDe?: string;
    roleEn?: string;
    roleFr?: string;
    bioDe?: string;
    bioEn?: string;
    bioFr?: string;
    linkedin?: string;
    imageUrl?: string;
    categoryIds?: string[];
    sortOrder?: number;
  };

  if (!name) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 });
  }

  const member = await prisma.teamMember.upsert({
    where: { name },
    update: {
      roleDe: roleDe ?? '',
      roleEn: roleEn ?? '',
      roleFr: roleFr ?? '',
      bioDe: bioDe ?? '',
      bioEn: bioEn ?? '',
      bioFr: bioFr ?? '',
      linkedin: linkedin ?? '',
      imageUrl: imageUrl ?? '',
      sortOrder: typeof sortOrder === 'number' ? sortOrder : 0,
      categories: {
        set: categoryIds?.map((id) => ({ id })),
      },
    },
    create: {
      name,
      roleDe: roleDe ?? '',
      roleEn: roleEn ?? '',
      roleFr: roleFr ?? '',
      bioDe: bioDe ?? '',
      bioEn: bioEn ?? '',
      bioFr: bioFr ?? '',
      linkedin: linkedin ?? '',
      imageUrl: imageUrl ?? '',
      sortOrder: typeof sortOrder === 'number' ? sortOrder : 0,
      categories: {
        connect: categoryIds?.map((id) => ({ id })),
      },
    },
  });

  const saved = await prisma.teamMember.findUnique({
    where: { id: member.id },
    include: { categories: { select: { id: true } } },
  });

  for (const locale of ['fr', 'en', 'de']) revalidatePath(`/${locale}/who-we-are`);

  return NextResponse.json(saved ? {
    ...saved,
    categoryIds: saved.categories.map((category) => category.id),
  } : { ...member, categoryIds: categoryIds ?? [] });
}

// PATCH /api/admin/team?id=<id> — update a team member by id
export async function PATCH(req: Request) {
  const unauthorized = await requirePermission('team:write');
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const body = await req.json();
  const { name, roleDe, roleEn, roleFr, bioDe, bioEn, bioFr, linkedin, imageUrl, categoryIds, sortOrder } = body as {
    name?: string;
    roleDe?: string;
    roleEn?: string;
    roleFr?: string;
    bioDe?: string;
    bioEn?: string;
    bioFr?: string;
    linkedin?: string;
    imageUrl?: string;
    categoryIds?: string[];
    sortOrder?: number;
  };

  const member = await prisma.teamMember.update({
    where: { id },
    data: {
      ...(typeof name === 'string' ? { name } : {}),
      ...(typeof roleDe === 'string' ? { roleDe } : {}),
      ...(typeof roleEn === 'string' ? { roleEn } : {}),
      ...(typeof roleFr === 'string' ? { roleFr } : {}),
      ...(typeof bioDe === 'string' ? { bioDe } : {}),
      ...(typeof bioEn === 'string' ? { bioEn } : {}),
      ...(typeof bioFr === 'string' ? { bioFr } : {}),
      ...(typeof linkedin === 'string' ? { linkedin } : {}),
      ...(typeof imageUrl === 'string' ? { imageUrl } : {}),
      ...(typeof sortOrder === 'number' ? { sortOrder } : {}),
      categories: {
        set: categoryIds?.map((id) => ({ id })),
      },
    },
  });

  const saved = await prisma.teamMember.findUnique({
    where: { id: member.id },
    include: { categories: { select: { id: true } } },
  });

  for (const locale of ['fr', 'en', 'de']) revalidatePath(`/${locale}/who-we-are`);

  return NextResponse.json(saved ? {
    ...saved,
    categoryIds: saved.categories.map((category) => category.id),
  } : { ...member, categoryIds: categoryIds ?? [] });
}

// DELETE /api/admin/team?id=<id> — delete a team member by id
export async function DELETE(req: Request) {
  const unauthorized = await requirePermission('team:delete');
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  await prisma.teamMember.delete({ where: { id } });
  for (const locale of ['fr', 'en', 'de']) revalidatePath(`/${locale}/who-we-are`);
  return NextResponse.json({ ok: true });
}
