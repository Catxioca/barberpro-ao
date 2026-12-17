import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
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
  if (!session) redirect('/login');
  if (session.role !== 'dono') redirect('/minha-agenda');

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
