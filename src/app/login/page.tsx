import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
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
  if (session) {
    redirect(getHomeRouteForRole(session.role));
  }

  return (
    <main className="barber-grid-bg flex min-h-screen items-center justify-center px-4 py-10">
      <LoginForm isSupabaseMode={isSupabaseConfigured()} />
    </main>
  );
}
