import { AccessDenied, requireSection } from '../components/AdminSectionGuard';
import { LEGACY_ADMIN_ID } from '@/lib/adminRoles';
import { INVITE_TTL_HOURS } from '@/lib/adminInvites';
import { MIN_OWNERS } from '@/lib/adminUsers';
import UsersAdmin from './UsersAdmin';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const user = await requireSection('/admin/users');
  if (!user) return <AccessDenied />;

  return (
    <UsersAdmin
      currentUserId={user.id}
      signedInWithLegacyAccount={user.id === LEGACY_ADMIN_ID}
      inviteTtlHours={INVITE_TTL_HOURS}
      minOwners={MIN_OWNERS}
    />
  );
}
