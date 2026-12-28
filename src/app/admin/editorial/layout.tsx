import { SectionLayout } from '../components/AdminSectionGuard';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SectionLayout href="/admin/editorial">{children}</SectionLayout>;
}
