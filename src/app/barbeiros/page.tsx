import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { BarbersManagerClient } from '@/components/BarbersManagerClient';
import { PortalShell } from '@/components/PortalShell';
import { getServerSession } from '@/lib/auth';
import { listBarbersWithRevenue } from '@/lib/management-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gestão de Barbeiros — BARBERPRO AO',
  description: 'Gerir barbeiros, especialidades e faturação diária e mensal.',
};

export default async function BarbersPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');
  if (session.role !== 'dono') redirect('/minha-agenda');

  const initialBarbers = await listBarbersWithRevenue(session);

  return (
    <PortalShell session={session}>
      <BarbersManagerClient initialBarbers={initialBarbers} />
    </PortalShell>
  );
}
