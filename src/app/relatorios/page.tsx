import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { PortalShell } from '@/components/PortalShell';
import { ReportsClient } from '@/components/ReportsClient';
import { getReportsData } from '@/lib/analytics-repository';
import { getServerSession } from '@/lib/auth';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Relatórios — BARBERPRO AO',
  description: 'Faturação dos últimos 7 e 30 dias, top barbeiros, top serviços e exportação WhatsApp.',
};

export default async function ReportsPage() {
  const session = await getServerSession();
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Relatórios"
        description="Faça login como Dono para consultar os relatórios de faturação e serviços."
      />
    );
  }
  if (session.role !== 'dono') {
    return (
      <AuthRequiredScreen
        title="Área reservada ao Dono"
        description="Apenas o Dono pode consultar os relatórios da barbearia."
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

  const initialData = await getReportsData(session);

  return (
    <PortalShell session={session}>
      <ReportsClient initialData={initialData} />
    </PortalShell>
  );
}
