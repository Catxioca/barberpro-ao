'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Store } from 'lucide-react';
import { DEMO_BARBERSHOPS_SUGGESTIONS } from '@/lib/constants';
import { normalizeSlug } from '@/lib/format';

export function BarbershopLauncher() {
  const router = useRouter();
  const [slugInput, setSlugInput] = useState('elite-luanda');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = normalizeSlug(slugInput || 'elite-luanda');
    router.push(`/barbearia/${target}`);
  }

  return (
    <div className="w-full rounded-2xl border border-gold-500/25 bg-obsidian-900/90 p-5 shadow-card backdrop-blur">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
        <Store className="h-4 w-4" />
        <span>Abrir Página Pública da Barbearia</span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="flex flex-1 items-center rounded-xl border border-white/10 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500/70">
          <span className="select-none text-xs text-white/45 sm:text-sm">/barbearia/</span>
          <input
            type="text"
            value={slugInput}
            onChange={(e) => setSlugInput(e.target.value)}
            placeholder="nome-da-barbearia"
            aria-label="Nome da barbearia na URL"
            className="w-full bg-transparent pl-1 text-sm font-medium text-white outline-none placeholder:text-white/30"
          />
        </div>

        <button
          type="submit"
          className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-obsidian-950 transition active:scale-[0.99]"
        >
          <span>Agendar Agora</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-white/45">Experimentar:</span>
        {DEMO_BARBERSHOPS_SUGGESTIONS.map((item) => (
          <button
            key={item.slug}
            type="button"
            onClick={() => router.push(`/barbearia/${item.slug}`)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-white/80 transition hover:border-gold-500/50 hover:text-gold-300"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
