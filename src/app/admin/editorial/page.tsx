import { can } from '@/lib/permissions';
import { AccessDenied, requireSection } from '../components/AdminSectionGuard';
import EditorialAssistant from './EditorialAssistant';

export const metadata = { title: 'Assistant éditorial · Admin Level Up' };

export default async function EditorialAssistantPage() {
  const user = await requireSection('/admin/editorial');
  if (!user || ![
    can(user, 'blog:write'),
    can(user, 'newsletter_campaigns:write'),
    can(user, 'media:write'),
  ].every(Boolean)) return <AccessDenied />;

  return <EditorialAssistant />;
}
