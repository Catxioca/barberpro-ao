import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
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
  if (!session) redirect('/login');
  if (session.role !== 'barbeiro') redirect('/dashboard');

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
