'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, LogOut, MessageCircle, ShieldAlert } from 'lucide-react';

interface BlockedBarbershopScreenProps {
  barbershopName: string;
}

export function BlockedBarbershopScreen({ barbershopName }: BlockedBarbershopScreenProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <main className="barber-grid-bg flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-red-500/40 bg-obsidian-900 p-7 text-center shadow-card">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-red-500/40 bg-red-500/15 text-red-400">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-300">
          <Lock className="h-3.5 w-3.5" />
          Acesso Bloqueado
        </span>

        <h1 className="mt-3 font-display text-2xl font-bold text-white">
          {barbershopName} está temporariamente bloqueada
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-white/65">
          O acesso ao painel de gestão e à página pública de marcações foi suspenso por assinatura
          pendente. Contacte o suporte BARBERPRO AO para reactivar de imediato.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <a
            href={`https://wa.me/244923456789?text=${encodeURIComponent(
              `Olá equipa BARBERPRO AO, preciso de regularizar a assinatura da barbearia ${barbershopName}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Regularizar no WhatsApp</span>
          </a>

          <Link
            href="/planos"
            className="rounded-xl border border-gold-500/35 bg-gold-500/10 px-5 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20"
          >
            Ver Planos de Assinatura
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 px-5 py-2.5 text-xs font-semibold text-white/75 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Terminar Sessão</span>
          </button>
        </div>
      </div>
    </main>
  );
}
