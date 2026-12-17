import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, MessageCircle, Scissors, ShieldCheck } from 'lucide-react';
import { PricingGrid } from '@/components/PricingGrid';

export const metadata: Metadata = {
  title: 'Planos de Assinatura — BARBERPRO AO',
  description:
    'Escolha o plano ideal para a sua barbearia em Angola: Básico (15.000 Kz), PRO (30.000 Kz) ou Premium (50.000 Kz).',
};

export default function PlansPage() {
  return (
    <main className="barber-grid-bg min-h-screen">
      <header className="border-b border-white/10 bg-obsidian-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-500/50 bg-gold-500/15 text-gold-400">
              <Scissors className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-bold text-white">
              BARBERPRO <span className="text-gold-400">AO</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-white/80 hover:border-gold-500/45 hover:text-gold-300"
            >
              Entrar
            </Link>
            <Link
              href="/registar"
              className="gold-button rounded-xl px-4 py-2 text-xs font-bold text-obsidian-950"
            >
              Criar Barbearia
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 transition hover:text-gold-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Voltar à página inicial</span>
        </Link>

        <div className="mt-5 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/35 bg-gold-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Preços transparentes em Kwanzas (Kz)
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold text-white sm:text-5xl">
            Planos feitos para a realidade das{' '}
            <span className="gold-gradient-text">Barbearias em Angola</span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-white/65 sm:text-base">
            Sem fidelização obrigatória. Comece hoje mesmo, organize a agenda dos seus barbeiros e
            faça upgrade sempre que a sua equipa crescer.
          </p>
        </div>

        <div className="mt-12">
          <PricingGrid />
        </div>

        {/* Bloco WhatsApp Comercial */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-3xl border border-gold-500/30 bg-obsidian-900 p-6 text-center sm:flex-row sm:text-left">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Precisa de ajuda para escolher o plano ou migrar a sua equipa?
            </h2>
            <p className="mt-1 text-sm text-white/60">
              Fale directamente com a equipa BARBERPRO AO no WhatsApp e activamos a sua barbearia em
              minutos.
            </p>
          </div>
          <a
            href={`https://wa.me/244923456789?text=${encodeURIComponent(
              'Olá BARBERPRO AO! Quero saber mais sobre os planos para a minha barbearia.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Falar no WhatsApp</span>
          </a>
        </div>
      </section>
    </main>
  );
}
