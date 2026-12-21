import type { Metadata } from 'next';
import { AlreadyLoggedInScreen } from '@/components/AlreadyLoggedInScreen';
import { LoginForm } from '@/components/LoginForm';
import { getHomeRouteForRole, getServerSession } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Entrar — BARBERPRO AO',
  description: 'Acesso reservado ao painel do dono e à agenda dos barbeiros.',
};

export default async function LoginPage() {
  const session = await getServerSession();

  return (
    <main className="barber-grid-bg flex min-h-screen items-center justify-center px-4 py-10">
      {session ? (
        <AlreadyLoggedInScreen
          userName={session.fullName}
          subtitle={session.barbershopName}
          roleLabel={session.role === 'dono' ? 'Dono' : 'Barbeiro'}
          destinationHref={getHomeRouteForRole(session.role)}
          destinationLabel={
            session.role === 'dono' ? 'Ir para o Dashboard' : 'Ir para a Minha Agenda'
          }
          logoutEndpoint="/api/auth/logout"
        />
      ) : (
        <LoginForm isSupabaseMode={isSupabaseConfigured()} />
      )}
    </main>
  );
}
