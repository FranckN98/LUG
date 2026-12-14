import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/adminAuth';
import { CountdownAdmin } from './CountdownAdmin';

export const metadata: Metadata = {
  title: 'Countdown — Admin',
};

export const dynamic = 'force-dynamic';

export default async function CountdownAdminPage() {
  if (!(await isAdmin())) redirect('/admin/login');
  return <CountdownAdmin />;
}
