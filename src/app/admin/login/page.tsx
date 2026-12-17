import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SuperAdminLoginForm } from '@/components/SuperAdminLoginForm';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getSuperAdminSession } from '@/lib/super-admin-auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Login Super Admin — BARBERPRO AO',
  description: 'Acesso exclusivo da administração global da plataforma BARBERPRO AO.',
};

export default async function SuperAdminLoginPage() {
  const session = await getSuperAdminSession();
  if (session) {
    redirect('/admin');
  }

  return (
    <main className="barber-grid-bg flex min-h-screen items-center justify-center px-4 py-10">
      <SuperAdminLoginForm isSupabaseMode={isSupabaseConfigured()} />
    </main>
  );
}
