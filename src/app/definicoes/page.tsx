import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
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
  if (!session) redirect('/login');
  if (session.role !== 'dono') redirect('/minha-agenda');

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
