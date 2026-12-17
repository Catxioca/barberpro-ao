import Link from 'next/link';
import {
  CalendarCheck2,
  Clock,
  MapPin,
  Scissors,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { BarbershopLauncher } from '@/components/BarbershopLauncher';
import { DEFAULT_SERVICES } from '@/lib/constants';
import { formatKz } from '@/lib/format';

export default function HomePage() {
  return (
    <main className="barber-grid-bg min-h-screen">
      {/* Navegação superior */}
      <header className="border-b border-white/10 bg-obsidian-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-500/50 bg-gold-500/15 text-gold-400">
              <Scissors className="h-4 w-4" />
            </span>
            <div>
              <span className="font-display text-lg font-bold tracking-wide text-white">
                BARBERPRO <span className="text-gold-400">AO</span>
              </span>
              <p className="text-[10px] uppercase tracking-[0.22em] text-white/45">
                Angola · SaaS Premium
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-white/85 transition hover:border-gold-500/45 hover:text-gold-300 sm:text-sm"
            >
              Entrar no Painel
            </Link>
            <Link
              href="/barbearia/elite-luanda"
              className="gold-button rounded-xl px-4 py-2 text-xs font-bold text-obsidian-950 transition sm:text-sm"
            >
              Testar Marcação
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-gold-500/10 px-3.5 py-1.5 text-xs font-semibold text-gold-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fase 1 · Marcações Online para Barbearias em Angola</span>
            </div>

            <h1 className="mt-5 font-display text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
              Gestão de <span className="gold-gradient-text">Barbearia Premium</span> pensada para
              Angola.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg">
              Marcações online sem filas, preços em Kwanzas (Kz), agenda por barbeiro das 08h às
              20h e bloqueio automático contra horários duplicados — tudo optimizado para telemóvel.
            </p>

            <div className="mt-8">
              <BarbershopLauncher />
            </div>
          </div>

          {/* Cartão Tabela de Serviços */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-gold-500/30 bg-obsidian-900 p-6 shadow-gold">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
                    Tabela de Referência
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-white">
                    Serviços Populares
                  </h2>
                </div>
                <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs font-bold text-gold-300">
                  Kz
                </span>
              </div>

              <ul className="mt-4 divide-y divide-white/10">
                {DEFAULT_SERVICES.map((service) => (
                  <li key={service.id} className="flex items-center justify-between gap-3 py-3.5">
                    <div>
                      <p className="font-semibold text-white">{service.name}</p>
                      <p className="text-xs text-white/50">{service.durationMinutes} min</p>
                    </div>
                    <span className="text-base font-bold text-gold-400">
                      {formatKz(service.priceKz)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-obsidian-950 px-4 py-3 text-xs text-white/65">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-gold-400" />
                  08:00 – 20:00 (30 min)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-gold-400" />
                  Luanda · Angola
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Pilares */}
        <div className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              icon: CalendarCheck2,
              title: 'Zero Horários Duplicados',
              description:
                'Validação automática por barbeiro, data e hora na interface, na API e na base de dados Supabase.',
            },
            {
              icon: Smartphone,
              title: 'Desenhado para Telemóvel',
              description:
                'Fluxo rápido em 6 passos com confirmação pronta para partilhar directamente no WhatsApp.',
            },
            {
              icon: ShieldCheck,
              title: 'Pronto para Cloudflare Pages',
              description:
                'Arquitectura Next.js 14 Edge Runtime veloz em todo o território angolano e de baixo custo.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-obsidian-900/80 p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/10 text-gold-400">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/60">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
