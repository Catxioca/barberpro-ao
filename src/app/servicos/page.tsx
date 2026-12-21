import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { PortalShell } from '@/components/PortalShell';
import { ServicesManagerClient } from '@/components/ServicesManagerClient';
import { getServerSession } from '@/lib/auth';
import { listServices } from '@/lib/management-repository';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gestão de Serviços — BARBERPRO AO',
  description: 'Defina preços em Kwanzas (Kz) e duração dos serviços da barbearia.',
};

export default async function ServicesPage() {
  const session = await getServerSession();
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Gestão de Serviços"
        description="Faça login como Dono para editar nomes, preços em Kz e duração dos seus serviços."
      />
    );
  }
  if (session.role !== 'dono') {
    return (
      <AuthRequiredScreen
        title="Área reservada ao Dono"
        description="Apenas o Dono pode gerir os serviços e preços da barbearia."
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

  const initialServices = await listServices(session);

  return (
    <PortalShell session={session}>
      <ServicesManagerClient
        initialServices={initialServices}
        barbershopSlug={session.barbershopSlug}
      />
    </PortalShell>
  );
}
