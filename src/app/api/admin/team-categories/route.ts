import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/adminAuth';

const CANONICAL_CATEGORIES = [
  { nameEn: 'Board Management', nameFr: 'Équipe dirigeante', nameDe: 'Leitungsteam', sortOrder: 10, memberNames: ['Franck Ngami', 'Vayesma Kamte', 'Valdo Djeumo', 'Ryan Curtis Doumbeu'] },
  { nameEn: 'IT', nameFr: 'Informatique', nameDe: 'IT', sortOrder: 20, memberNames: ['Franck Ngami', 'Ryan Curtis Doumbeu'] },
  { nameEn: 'Event Coordination', nameFr: 'Coordination événementielle', nameDe: 'Eventkoordination', sortOrder: 30, memberNames: ['Nelly Ateba', 'Sonia Nguembou'] },
  { nameEn: 'Marketing', nameFr: 'Marketing', nameDe: 'Marketing', sortOrder: 40, memberNames: ['Sharone Binyom', 'Armelle Nechi', 'Valdo Djeumo', 'Tsague Serena Noumedem', 'Florent Ateba'] },
  { nameEn: 'Partnerships', nameFr: 'Partenariats', nameDe: 'Partnerschaften', sortOrder: 50, memberNames: ['Franck Ngami', 'Daniela Tcheinwo'] },
];

async function syncCanonicalCategories() {
  const memberNames = CANONICAL_CATEGORIES
    .map((category) => category.memberNames)
    .reduce((all, names) => all.concat(names), []);
  const uniqueMemberNames = Array.from(new Set(memberNames));
  const members = await prisma.teamMember.findMany({
    where: { name: { in: uniqueMemberNames } },
    select: { id: true, name: true },
  });
  const memberIdByName = new Map(members.map((member) => [member.name, member.id]));

  const keptIds: string[] = [];

  for (const category of CANONICAL_CATEGORIES) {
    let stored = await prisma.teamCategory.findFirst({
      where: {
        OR: [
          { nameEn: category.nameEn },
          { nameFr: category.nameFr },
          { nameDe: category.nameDe },
        ],
      },
    });

    const memberIds = category.memberNames
      .map((name) => memberIdByName.get(name))
      .filter((id): id is string => Boolean(id));

    if (stored) {
      stored = await prisma.teamCategory.update({
        where: { id: stored.id },
        data: {
          nameEn: category.nameEn,
          nameFr: category.nameFr,
          nameDe: category.nameDe,
          sortOrder: category.sortOrder,
          members: { set: memberIds.map((id) => ({ id })) },
        },
      });
    } else {
      stored = await prisma.teamCategory.create({
        data: {
          nameEn: category.nameEn,
          nameFr: category.nameFr,
          nameDe: category.nameDe,
          sortOrder: category.sortOrder,
          members: { connect: memberIds.map((id) => ({ id })) },
        },
      });
    }

    keptIds.push(stored.id);
  }

  await prisma.teamCategory.deleteMany({ where: { id: { notIn: keptIds } } });

  return prisma.teamCategory.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { members: true } } },
  });
}

function revalidateTeamPages() {
  for (const locale of ['fr', 'en', 'de']) revalidatePath(`/${locale}/who-we-are`);
}

export async function GET() {
  const unauthorized = requireAdmin();
  if (unauthorized) return unauthorized;
  const categories = await syncCanonicalCategories();
  return NextResponse.json(categories);
}

export async function POST(req: Request) {
  const unauthorized = requireAdmin();
  if (unauthorized) return unauthorized;
  const body = await req.json();
  const nameDe = String(body.nameDe ?? '').trim();
  const nameEn = String(body.nameEn ?? '').trim();
  const nameFr = String(body.nameFr ?? '').trim();
  if (!nameDe || !nameEn || !nameFr) return NextResponse.json({ error: 'Names are required' }, { status: 400 });
  const category = await prisma.teamCategory.create({ data: { nameDe, nameEn, nameFr, sortOrder: Number(body.sortOrder ?? 0) } });
  revalidateTeamPages();
  return NextResponse.json(category);
}

export async function PATCH(req: Request) {
  const unauthorized = requireAdmin();
  if (unauthorized) return unauthorized;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (typeof body.nameDe === 'string') data.nameDe = body.nameDe.trim();
  if (typeof body.nameEn === 'string') data.nameEn = body.nameEn.trim();
  if (typeof body.nameFr === 'string') data.nameFr = body.nameFr.trim();
  if (typeof body.sortOrder === 'number') data.sortOrder = body.sortOrder;
  const category = await prisma.teamCategory.update({ where: { id }, data });
  revalidateTeamPages();
  return NextResponse.json(category);
}

export async function DELETE(req: Request) {
  const unauthorized = requireAdmin();
  if (unauthorized) return unauthorized;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
  await prisma.teamCategory.delete({ where: { id } });
  revalidateTeamPages();
  return NextResponse.json({ ok: true });
}
