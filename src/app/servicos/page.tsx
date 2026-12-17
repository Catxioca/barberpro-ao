import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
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
  if (!session) redirect('/login');
  if (session.role !== 'dono') redirect('/minha-agenda');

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
