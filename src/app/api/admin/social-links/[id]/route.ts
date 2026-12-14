import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/adminAuth';
import { resolveSocialLinkCoverImage, translateSocialLinkFields } from '@/lib/socialLinks';

function parseUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if (!value) return null;
  if (value.startsWith('/')) return value;
  if (value.startsWith('mailto:') || value.startsWith('tel:')) return value;

  let candidate = value;
  if (!/^https?:\/\//i.test(candidate)) {
    const looksLikeHostname = /^(?:www\.)?[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(candidate) || candidate.includes('instagram.com') || candidate.includes('linkedin.com') || candidate.includes('facebook.com') || candidate.includes('youtube.com') || candidate.includes('tiktok.com') || candidate.includes('x.com');
    if (looksLikeHostname) candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const unauthorized = await requirePermission('linktree:write');
  if (unauthorized) return unauthorized;

  const { id } = await params;

  const current = await prisma.socialLink.findUnique({ where: { id } });
  if (!current) {
    return NextResponse.json({ error: 'Lien introuvable.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 });
  }

  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const data: Record<string, unknown> = {};

  if (typeof record.title === 'string') {
    const title = record.title.trim();
    if (!title) return NextResponse.json({ error: 'Le titre est requis.' }, { status: 400 });
    data.title = title;
  }

  if ('url' in record) {
    const url = parseUrl(record.url);
    if (!url) return NextResponse.json({ error: 'URL invalide.' }, { status: 400 });
    data.url = url;
  }

  if (typeof record.description === 'string') data.description = record.description.trim();
  if ('coverImageUrl' in record) {
    data.coverImageUrl =
      typeof record.coverImageUrl === 'string' && record.coverImageUrl.trim()
        ? record.coverImageUrl.trim()
        : resolveSocialLinkCoverImage(
            typeof data.title === 'string' ? data.title : current.title,
            typeof data.url === 'string' ? data.url : current.url,
          );
  } else {
    const hasCurrentCover = Boolean(current.coverImageUrl && current.coverImageUrl.trim());
    if (!hasCurrentCover) {
      data.coverImageUrl = resolveSocialLinkCoverImage(
        typeof data.title === 'string' ? data.title : current.title,
        typeof data.url === 'string' ? data.url : current.url,
      );
    }
  }
  if (typeof record.sortOrder === 'number') data.sortOrder = record.sortOrder;
  if (typeof record.isActive === 'boolean') data.isActive = record.isActive;
  if (typeof record.isNew === 'boolean') data.isNew = record.isNew;
  if (typeof record.isDiscoverable === 'boolean') data.isDiscoverable = record.isDiscoverable;
  if ('categoryId' in record) {
    data.categoryId = typeof record.categoryId === 'string' && record.categoryId.trim() ? record.categoryId.trim() : null;
  }

  try {
    const updated = await prisma.socialLink.update({ where: { id }, data });

    // Best-effort: re-translate to EN & DE when the source text changed on a manual link.
    if (!updated.isFeatured && (typeof data.title === 'string' || typeof data.description === 'string')) {
      translateSocialLinkFields(updated.id, updated.title, updated.description ?? '').catch(() => {});
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Lien introuvable.' }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const unauthorized = await requirePermission('linktree:delete');
  if (unauthorized) return unauthorized;

  const { id } = await params;

  try {
    await prisma.socialLink.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Lien introuvable.' }, { status: 404 });
  }
}
