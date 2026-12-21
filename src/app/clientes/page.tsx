import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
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
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Clientes"
        description="Faça login como Dono para consultar a lista e o histórico de clientes."
      />
    );
  }
  if (session.role !== 'dono') {
    return (
      <AuthRequiredScreen
        title="Área reservada ao Dono"
        description="Apenas o Dono pode consultar a gestão de clientes."
        wrongRole={{
          currentRoleLabel: 'Barbeiro',
          homeHref: '/minha-agenda',
          homeLabel: 'Ir para a Minha Agenda',
        }}
      />
    );
  }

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
