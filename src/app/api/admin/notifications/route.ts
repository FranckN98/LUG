import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authorize } from '@/lib/adminAuth';
import { can, type Permission } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

/**
 * Each category holds data from one section, so it is only shown to roles
 * that may read that section. Contact messages carry names and emails, so
 * they follow the members (personal data) permission.
 */
const CATEGORY_PERMISSION: Record<'members' | 'messages' | 'blog', Permission> = {
  members: 'members:read',
  messages: 'members:read',
  blog: 'blog:read',
};

export async function GET() {
  const { user, response } = await authorize('dashboard:read');
  if (response) return response;

  const show = {
    members: can(user, CATEGORY_PERMISSION.members),
    messages: can(user, CATEGORY_PERMISSION.messages),
    blog: can(user, CATEGORY_PERMISSION.blog),
  };

  try {
    const [pendingMembers, unreadMessages, unseenInteractions, recentMembers, recentMessages, recentInteractions] = await Promise.all([
      show.members ? prisma.member.count({ where: { applicationStatus: 'pending' } }) : 0,
      show.messages ? prisma.contactMessage.count({ where: { read: false } }) : 0,
      show.blog ? prisma.blogInteraction.count({ where: { seenByAdmin: false } }) : 0,
      show.members
        ? prisma.member.findMany({
            where: { applicationStatus: 'pending' },
            select: { id: true, firstName: true, lastName: true, email: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
            take: 5,
          })
        : [],
      show.messages
        ? prisma.contactMessage.findMany({
            where: { read: false },
            select: { id: true, name: true, email: true, message: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
            take: 5,
          })
        : [],
      show.blog
        ? prisma.blogInteraction.findMany({
            where: { seenByAdmin: false },
            orderBy: { createdAt: 'desc' },
            take: 5,
            select: {
              id: true,
              type: true,
              shareChannel: true,
              createdAt: true,
              blogPost: { select: { id: true, title: true } },
            },
          })
        : [],
    ]);

    const total = pendingMembers + unreadMessages + unseenInteractions;

    return NextResponse.json({
      ok: true,
      counts: {
        members: pendingMembers,
        messages: unreadMessages,
        blog: unseenInteractions,
        total,
      },
      items: {
        members: recentMembers,
        messages: recentMessages,
        blog: recentInteractions,
      },
    });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('[admin/notifications]', e);
    return NextResponse.json({ ok: false, error: 'server_error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { user, response } = await authorize('dashboard:read');
  if (response) return response;

  try {
    const body = (await req.json().catch(() => ({}))) as { categories?: string[] };
    const cats = Array.isArray(body.categories) && body.categories.length > 0 ? body.categories : ['messages', 'blog'];

    // Marking as seen only applies to categories this role can see.
    if (cats.includes('messages') && can(user, CATEGORY_PERMISSION.messages)) {
      await prisma.contactMessage.updateMany({ where: { read: false }, data: { read: true } });
    }
    if (cats.includes('blog') && can(user, CATEGORY_PERMISSION.blog)) {
      await prisma.blogInteraction.updateMany({ where: { seenByAdmin: false }, data: { seenByAdmin: true } });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('[admin/notifications/mark-seen]', e);
    return NextResponse.json({ ok: false, error: 'server_error' }, { status: 500 });
  }
}
