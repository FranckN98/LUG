import { AccessDenied, requireSection } from '../components/AdminSectionGuard';
import SpeakerApplicationsAdmin from './SpeakerApplicationsAdmin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function SpeakerApplicationsPage() {
  const user = await requireSection('/admin/speaker-applications');
  if (!user) return <AccessDenied />;
  return <SpeakerApplicationsAdmin />;
}
