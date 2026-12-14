import { getAdminUser } from '@/lib/adminAuth';
import { ROLE_PERMISSIONS } from '@/lib/permissions';
import AdminShell from './components/AdminShell';

/**
 * Loads the signed-in admin once and hands the shell their permissions, so
 * the menu only shows what their role may open. This only shapes the
 * interface: each section's layout and each API route check on the server.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser();
  return (
    <AdminShell
      user={user ? { name: user.name, email: user.email, role: user.role } : null}
      permissions={user ? Array.from(ROLE_PERMISSIONS[user.role]) : []}
    >
      {children}
    </AdminShell>
  );
}
