import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { BlockedBarbershopScreen } from '@/components/BlockedBarbershopScreen';
import { CashClosingClient } from '@/components/CashClosingClient';
import { PortalShell } from '@/components/PortalShell';
import { getCashClosingData } from '@/lib/analytics-repository';
import { getServerSession } from '@/lib/auth';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Fecho de Caixa — BARBERPRO AO',
  description: 'Fecho de caixa diário em Kwanzas separado por Dinheiro, Multicaixa Express e TPA.',
};

export default async function CashPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');
  if (session.role !== 'dono') redirect('/minha-agenda');

  const platformInfo = await getBarbershopPlatformInfo(session.barbershopSlug);
  if (platformInfo.status === 'bloqueada') {
    return <BlockedBarbershopScreen barbershopName={session.barbershopName} />;
  }

  const initialData = await getCashClosingData(session);

  return (
    <PortalShell session={session}>
      <CashClosingClient initialData={initialData} />
    </PortalShell>
  );
}
