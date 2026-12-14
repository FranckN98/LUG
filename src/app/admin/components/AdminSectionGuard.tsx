import { redirect } from 'next/navigation';
import { getAdminUser, type AdminSessionUser } from '@/lib/adminAuth';
import { can } from '@/lib/permissions';
import { sectionByHref } from '@/lib/adminSections';

/**
 * Server-side check for an admin page. Redirects to the login page without a
 * valid session; returns null when the role may not open the section.
 *
 * Each section folder has a layout.tsx that calls this (it covers every
 * sub-page, including client pages). Pages that read the database themselves
 * call it again: Next.js does not re-render a layout on every navigation, so
 * a page must not rely on its layout alone to protect its data.
 */
export async function requireSection(href: string): Promise<AdminSessionUser | null> {
  const user = await getAdminUser();
  if (!user) redirect(`/admin/login?from=${encodeURIComponent(href)}`);
  return can(user, sectionByHref(href).permission) ? user : null;
}

export function AccessDenied() {
  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300/80">Accès refusé</p>
      <h1 className="mt-3 text-2xl font-bold text-white">Votre rôle ne donne pas accès à cette section</h1>
      <p className="mt-3 text-sm text-white/60">
        Si vous en avez besoin, demandez à un owner de modifier votre rôle.
      </p>
      <a href="/admin" className="mt-8 inline-block rounded-xl bg-white/10 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/15">
        Retour au dashboard
      </a>
    </div>
  );
}

/** Layout for a section folder: renders the section only for roles allowed to open it. */
export async function SectionLayout({ href, children }: { href: string; children: React.ReactNode }) {
  const user = await requireSection(href);
  return user ? <>{children}</> : <AccessDenied />;
}
