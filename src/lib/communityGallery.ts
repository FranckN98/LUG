import { prisma } from '@/lib/prisma';

/**
 * Returns the community gallery images managed from the admin media library.
 * Only Media rows in category "community" are public; no public/community
 * filesystem scan is used, because static files are not admin-managed.
 */
export async function getPublicCommunityGallery(): Promise<Array<{ src: string; alt: string }>> {
  try {
    const rows = await prisma.media.findMany({
      where: { category: 'community' },
      orderBy: { createdAt: 'desc' },
      select: { url: true, altText: true },
    });

    const seen = new Set<string>();
    const out: Array<{ src: string; alt: string }> = [];

    for (const row of rows) {
      if (!row.url || seen.has(row.url)) continue;
      seen.add(row.url);
      out.push({ src: row.url, alt: row.altText || 'Level Up in Germany' });
    }

    return out;
  } catch {
    return [];
  }
}
