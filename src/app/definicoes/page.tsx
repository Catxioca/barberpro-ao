import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
import { BarbershopSettingsClient } from '@/components/BarbershopSettingsClient';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { PortalShell } from '@/components/PortalShell';
import { getServerSession } from '@/lib/auth';
import { getBarbershopSettings } from '@/lib/management-repository';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Definições da Barbearia — BARBERPRO AO',
  description: 'Personalize o nome, slogan, WhatsApp, logo, horários e dias de funcionamento.',
};

export default async function SettingsPage() {
  const session = await getServerSession();
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Definições da Barbearia"
        description="Faça login como Dono para configurar horários de abertura/fecho, WhatsApp e perfil."
      />
    );
  }
  if (session.role !== 'dono') {
    return (
      <AuthRequiredScreen
        title="Área reservada ao Dono"
        description="Apenas o Dono pode alterar as definições da barbearia."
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

  const initialSettings = await getBarbershopSettings(session);

  return (
    <PortalShell session={session}>
      <BarbershopSettingsClient initialSettings={initialSettings} />
    </PortalShell>
  );
}
