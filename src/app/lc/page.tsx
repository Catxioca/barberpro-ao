import type { Metadata } from 'next';
import BarbershopBookingPage from '@/app/barbearia/[nome]/page';
import { getSupabaseClient } from '@/lib/supabase';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Laura Cabeleireira — Marcação Online | BARBERPRO AO',
  description: 'Marca o teu serviço online em Laura Cabeleireira sem filas e com confirmação imediata.',
};

async function resolveLauraSlug(): Promise<string> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from('barbershops')
        .select('slug')
        .in('slug', ['laura-cabeleireira', 'laura-cabeleira'])
        .eq('active', true)
        .limit(1)
        .maybeSingle();
      if (data?.slug) {
        return data.slug;
      }
    } catch {
      // Fallback seguro sem redireccionamentos
    }
  }
  return 'laura-cabeleireira';
}

export default async function LauraShortLinkPage() {
  const slug = await resolveLauraSlug();
  return <BarbershopBookingPage params={{ nome: slug }} />;
}
