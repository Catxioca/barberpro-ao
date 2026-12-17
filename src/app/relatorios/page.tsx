import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PortalShell } from '@/components/PortalShell';
import { ReportsClient } from '@/components/ReportsClient';
import { getReportsData } from '@/lib/analytics-repository';
import { getServerSession } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Relatórios — BARBERPRO AO',
  description: 'Faturação dos últimos 7 e 30 dias, top barbeiros, top serviços e exportação WhatsApp.',
};

export default async function ReportsPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');
  if (session.role !== 'dono') redirect('/minha-agenda');

  const initialData = await getReportsData(session);

  return (
    <PortalShell session={session}>
      <ReportsClient initialData={initialData} />
    </PortalShell>
  );
}
