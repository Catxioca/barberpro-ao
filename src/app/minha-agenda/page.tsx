import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
import { BarberAgendaClient } from '@/components/BarberAgendaClient';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { PortalShell } from '@/components/PortalShell';
import { getServerSession } from '@/lib/auth';
import { getBarberAgendaData } from '@/lib/management-repository';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Minha Agenda — BARBERPRO AO',
  description: 'Agenda diária do barbeiro com gestão de marcações e bloqueio de horários.',
};

export default async function MyAgendaPage() {
  const session = await getServerSession();
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Minha Agenda"
        description="Faça login na sua conta de Barbeiro para ver as suas marcações do dia."
      />
    );
  }
  if (session.role !== 'barbeiro') {
    return (
      <AuthRequiredScreen
        title="Área reservada ao Barbeiro"
        description="A sua conta tem perfil de Dono. Aceda ao painel de gestão abaixo."
        wrongRole={{
          currentRoleLabel: 'Dono',
          homeHref: '/dashboard',
          homeLabel: 'Ir para o Dashboard',
        }}
      />
    );
  }

  const platformInfo = await getBarbershopPlatformInfo(session.barbershopSlug);
  if (platformInfo.status === 'bloqueada') {
    return <BlockedBarbershopScreen barbershopName={session.barbershopName} />;
  }

  const initialData = await getBarberAgendaData(session);

  return (
    <PortalShell session={session}>
      <BarberAgendaClient initialData={initialData} />
    </PortalShell>
  );
}
