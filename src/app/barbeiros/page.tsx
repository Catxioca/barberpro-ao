import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
import { BarbersManagerClient } from '@/components/BarbersManagerClient';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { PortalShell } from '@/components/PortalShell';
import { getServerSession } from '@/lib/auth';
import { listBarbersWithRevenue } from '@/lib/management-repository';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gestão de Barbeiros — BARBERPRO AO',
  description: 'Gerir barbeiros, especialidades e faturação diária e mensal.',
};

export default async function BarbersPage() {
  const session = await getServerSession();
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Gestão de Barbeiros"
        description="Faça login como Dono para gerir os barbeiros e a faturação da equipa."
      />
    );
  }
  if (session.role !== 'dono') {
    return (
      <AuthRequiredScreen
        title="Área reservada ao Dono"
        description="Apenas o Dono pode gerir a equipa de barbeiros."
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

  const initialBarbers = await listBarbersWithRevenue(session);

  return (
    <PortalShell session={session}>
      <BarbersManagerClient
        initialBarbers={initialBarbers}
        currentPlanCode={platformInfo.planCode}
      />
    </PortalShell>
  );
}
