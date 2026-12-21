import type { Metadata } from 'next';
import { AuthRequiredScreen } from '@/components/AuthRequiredScreen';
import { SuperAdminDashboardClient } from '@/components/SuperAdminDashboardClient';
import { getSuperAdminDashboardData } from '@/lib/platform-repository';
import { getSuperAdminSession } from '@/lib/super-admin-auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Super Admin — BARBERPRO AO',
  description: 'Painel global do dono da plataforma BARBERPRO AO.',
};

export default async function SuperAdminPage() {
  const session = await getSuperAdminSession();
  if (!session) {
    return (
      <AuthRequiredScreen
        title="Painel Super Admin"
        description="Inicie sessão como Super Administrador para gerir todas as barbearias da plataforma."
        loginHref="/admin/login"
        loginLabel="Fazer login Super Admin"
      />
    );
  }

  const initialData = await getSuperAdminDashboardData(session);

  return <SuperAdminDashboardClient session={session} initialData={initialData} />;
}
