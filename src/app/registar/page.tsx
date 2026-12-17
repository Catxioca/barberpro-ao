import type { Metadata } from 'next';
import { RegisterBarbershopForm } from '@/components/RegisterBarbershopForm';
import { normalizePlanCode } from '@/lib/plans';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registar Nova Barbearia — BARBERPRO AO',
  description:
    'Crie a página de marcações online da sua barbearia em Angola em menos de 1 minuto.',
};

interface RegisterPageProps {
  searchParams?: {
    plano?: string;
  };
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  const initialPlanCode = normalizePlanCode(searchParams?.plano);

  return (
    <main className="barber-grid-bg flex min-h-screen items-center justify-center px-4 py-10">
      <RegisterBarbershopForm initialPlanCode={initialPlanCode} />
    </main>
  );
}
