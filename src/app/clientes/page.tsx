import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { ClientsManagerClient } from '@/components/ClientsManagerClient';
import { PortalShell } from '@/components/PortalShell';
import { getClientsListData } from '@/lib/analytics-repository';
import { getServerSession } from '@/lib/auth';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Clientes — BARBERPRO AO',
  description: 'Lista de clientes, histórico de marcações, total gasto em Kz e contacto WhatsApp.',
};

interface ClientsPageProps {
  searchParams?: {
    filtro?: string;
  };
}

export default async function ClientsPage({ searchParams }: ClientsPageProps) {
  const session = await getServerSession();
  if (!session) redirect('/login');
  if (session.role !== 'dono') redirect('/minha-agenda');

  const platformInfo = await getBarbershopPlatformInfo(session.barbershopSlug);
  if (platformInfo.status === 'bloqueada') {
    return <BlockedBarbershopScreen barbershopName={session.barbershopName} />;
  }

  const initialData = await getClientsListData(session);
  const initialOnlyInactive = searchParams?.filtro === 'sumidos';

  return (
    <PortalShell session={session}>
      <ClientsManagerClient
        initialData={initialData}
        initialOnlyInactive={initialOnlyInactive}
      />
    </PortalShell>
  );
}
