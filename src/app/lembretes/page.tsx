import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { PortalShell } from '@/components/PortalShell';
import { RemindersClient } from '@/components/RemindersClient';
import { getTomorrowRemindersData } from '@/lib/analytics-repository';
import { getServerSession } from '@/lib/auth';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Lembretes WhatsApp — BARBERPRO AO',
  description: 'Envie lembretes automáticos via WhatsApp para as marcações de amanhã.',
};

export default async function RemindersPage() {
  const session = await getServerSession();
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Lembretes WhatsApp"
        description="Faça login como Dono para enviar lembretes automáticos às marcações de amanhã."
      />
    );
  }
  if (session.role !== 'dono') {
    return (
      <AuthRequiredScreen
        title="Área reservada ao Dono"
        description="Apenas o Dono pode gerir os lembretes WhatsApp."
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

  const initialData = await getTomorrowRemindersData(session);

  return (
    <PortalShell session={session}>
      <RemindersClient initialData={initialData} />
    </PortalShell>
  );
}
