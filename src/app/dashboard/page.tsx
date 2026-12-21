import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { OwnerDashboardClient } from '@/components/OwnerDashboardClient';
import { PortalShell } from '@/components/PortalShell';
import { getServerSession } from '@/lib/auth';
import { getOwnerDashboardData } from '@/lib/management-repository';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dashboard do Dono — BARBERPRO AO',
  description: 'Acompanhe a faturação do dia, marcações e equipa em tempo real.',
};

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Dashboard do Dono"
        description="Faça login na conta da sua barbearia para gerir marcações, equipa e faturação."
      />
    );
  }
  if (session.role !== 'dono') {
    return (
      <AuthRequiredScreen
        title="Área reservada ao Dono"
        description="A sua conta tem perfil de Barbeiro. Aceda à sua agenda diária abaixo."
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

  const initialData = await getOwnerDashboardData(session);

  return (
    <PortalShell session={session}>
      <OwnerDashboardClient initialData={initialData} />
    </PortalShell>
  );
}
