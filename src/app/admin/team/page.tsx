import { AccessDenied, requireSection } from '../components/AdminSectionGuard';
import { prisma } from '@/lib/prisma';
import { TeamMembersEditor } from './TeamMembersEditor';
import { CORE_TEAM_MEMBERS } from '@/content/core-team';
import { whoWeAreContent, type WhoWeArePageCopy } from '@/content/who-we-are';

export default async function AdminTeamPage() {
  if (!(await requireSection('/admin/team'))) return <AccessDenied />;

  const initialPageCopy: Record<'de' | 'en' | 'fr', WhoWeArePageCopy> = { ...whoWeAreContent };

  try {
    const storedCopies = await prisma.whoWeAreContent.findMany();
    for (const storedCopy of storedCopies) {
      if (storedCopy.locale === 'de' || storedCopy.locale === 'en' || storedCopy.locale === 'fr') {
        const { id: _id, locale: _locale, createdAt: _createdAt, updatedAt: _updatedAt, ...copy } = storedCopy;
        initialPageCopy[storedCopy.locale] = { ...whoWeAreContent[storedCopy.locale], ...copy };
      }
    }
  } catch {
    // Keep the existing translated content as editable defaults before migration.
  }

  let dbMembers: {
    id: string;
    name: string;
    roleDe: string;
    roleEn: string;
    roleFr: string;
    bioDe: string;
    bioEn: string;
    bioFr: string;
    linkedin: string;
    imageUrl: string;
    categoryIds: string[];
    sortOrder: number;
  }[] = [];

  try {
    const rows = await prisma.teamMember.findMany({
      where: {},
      include: { categories: { select: { id: true } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    if (rows.length > 0) {
      dbMembers = rows.map((row) => {
        const staticMember = CORE_TEAM_MEMBERS.find((member) => member.name === row.name);
        return {
          id: row.id,
          name: row.name,
          roleDe: row.roleDe ?? '',
          roleEn: row.roleEn ?? '',
          roleFr: row.roleFr ?? '',
          bioDe: row.bioDe ?? '',
          bioEn: row.bioEn ?? '',
          bioFr: row.bioFr ?? '',
          linkedin: row.linkedin ?? '',
          imageUrl: row.imageUrl || staticMember?.image || '/team/core-01.png',
          categoryIds: row.categories.map((category) => category.id),
          sortOrder: typeof row.sortOrder === 'number' ? row.sortOrder : 0,
        };
      });
    } else {
      dbMembers = CORE_TEAM_MEMBERS.map((m, index) => ({
        id: `draft-${index}-${m.name.toLowerCase().replace(/\s+/g, '-')}`,
        name: m.name,
        roleDe: m.role.de,
        roleEn: m.role.en,
        roleFr: m.role.fr,
        bioDe: '',
        bioEn: '',
        bioFr: '',
        linkedin: '',
        imageUrl: m.image,
        categoryIds: [],
        sortOrder: index * 10,
      }));
    }
  } catch {
    // DB not yet migrated — start from static members in draft mode
    dbMembers = CORE_TEAM_MEMBERS.map((m, index) => ({
      id: `draft-${index}-${m.name.toLowerCase().replace(/\s+/g, '-')}`,
      name: m.name,
      roleDe: m.role.de,
      roleEn: m.role.en,
      roleFr: m.role.fr,
      bioDe: '',
      bioEn: '',
      bioFr: '',
      linkedin: '',
      imageUrl: m.image,
      categoryIds: [],
      sortOrder: index * 10,
    }));
  }

  return <TeamMembersEditor initialData={dbMembers} initialPageCopy={initialPageCopy} />;
}
