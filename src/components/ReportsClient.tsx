'use client';

import { useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  Copy,
  MessageCircle,
  Scissors,
  TrendingUp,
} from 'lucide-react';
import { formatKz } from '@/lib/format';
import type { ReportsData } from '@/types/management';

interface ReportsClientProps {
  initialData: ReportsData;
}

export function ReportsClient({ initialData }: ReportsClientProps) {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [copied, setCopied] = useState(false);

  const series = range === '7d' ? initialData.last7Days : initialData.last30Days;
  const maxDayValue = Math.max(...series.map((item) => item.totalKz), 1000);
  const maxBarberValue = Math.max(...initialData.topBarbersMonth.map((b) => b.totalKz), 1);
  const maxServiceCount = Math.max(...initialData.topServices.map((s) => s.count), 1);

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    initialData.whatsappReportText
  )}`;

  async function handleCopyReport() {
    try {
      await navigator.clipboard.writeText(initialData.whatsappReportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Análise & Desempenho
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Relatórios da Barbearia
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Evolução da faturação, melhores barbeiros do mês e serviços mais pedidos.
          </p>
        </div>

        <a
          href={whatsappShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-obsidian-950 shadow-gold transition sm:text-sm"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Exportar Relatório do Dia no WhatsApp</span>
        </a>
      </div>

      {/* Cards de Resumo 7 dias e 30 dias */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-gold-500/40 bg-obsidian-900 p-5 shadow-gold">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gold-300">
              Faturação · Últimos 7 Dias
            </span>
            <TrendingUp className="h-5 w-5 text-gold-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-gold-400">
            {formatKz(initialData.revenueLast7DaysKz)}
          </p>
          <p className="mt-1 text-xs text-white/50">
            Média diária: {formatKz(initialData.revenueLast7DaysKz / 7)}
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-obsidian-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/65">
              Faturação · Últimos 30 Dias
            </span>
            <BarChart3 className="h-5 w-5 text-gold-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {formatKz(initialData.revenueLast30DaysKz)}
          </p>
          <p className="mt-1 text-xs text-white/50">
            Média diária: {formatKz(initialData.revenueLast30DaysKz / 30)}
          </p>
        </div>
      </section>

      {/* Gráfico Simples 7 dias / 30 dias */}
      <section className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Evolução de Faturação ({range === '7d' ? 'Últimos 7 dias' : 'Últimos 30 dias'})
            </h2>
            <p className="mt-0.5 text-xs text-white/55">Valores diários em Kwanzas (Kz)</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRange('7d')}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                range === '7d'
                  ? 'border-gold-500 bg-gold-500/15 text-gold-300'
                  : 'border-white/10 bg-obsidian-950 text-white/60 hover:text-white'
              }`}
            >
              7 dias
            </button>
            <button
              type="button"
              onClick={() => setRange('30d')}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                range === '30d'
                  ? 'border-gold-500 bg-gold-500/15 text-gold-300'
                  : 'border-white/10 bg-obsidian-950 text-white/60 hover:text-white'
              }`}
            >
              30 dias
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto pb-2">
          <div
            className={`flex h-56 items-end gap-2 ${
              range === '30d' ? 'min-w-[680px]' : 'min-w-full'
            }`}
          >
            {series.map((point) => {
              const heightPct = Math.max(
                point.totalKz > 0 ? 10 : 3,
                Math.round((point.totalKz / maxDayValue) * 100)
              );

              return (
                <div
                  key={point.date}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                >
                  {range === '7d' && (
                    <span className="text-[10px] font-semibold text-gold-300">
                      {point.totalKz > 0 ? formatKz(point.totalKz) : '0 Kz'}
                    </span>
                  )}

                  <div
                    title={`${point.shortLabel}: ${formatKz(point.totalKz)} (${point.count} atend.)`}
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[44px] rounded-t-xl border transition ${
                      point.totalKz > 0
                        ? 'border-gold-400/60 bg-gradient-to-t from-gold-600/80 to-gold-300 group-hover:brightness-110'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  />

                  <span className="text-[10px] text-white/50">{point.shortLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Top 3 Barbeiros + Top 3 Serviços */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Top 3 Barbeiros do Mês */}
        <div className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-6">
          <div className="flex items-center gap-2 border-b border-white/10 pb-4">
            <Award className="h-5 w-5 text-gold-400" />
            <h2 className="font-display text-xl font-bold text-white">
              Top 3 Barbeiros do Mês
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            {initialData.topBarbersMonth.map((barber, index) => {
              const barPct = Math.round((barber.totalKz / maxBarberValue) * 100);
              return (
                <div key={barber.barberId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/15 text-xs font-bold text-gold-300">
                        {index + 1}º
                      </span>
                      <div>
                        <p className="font-bold text-white">{barber.barberName}</p>
                        <p className="text-[11px] text-white/50">
                          {barber.cutsCount} atendimentos no mês
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-gold-400">{formatKz(barber.totalKz)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{ width: `${Math.max(barPct, 4)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-300"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top 3 Serviços Mais Pedidos */}
        <div className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-6">
          <div className="flex items-center gap-2 border-b border-white/10 pb-4">
            <Scissors className="h-5 w-5 text-gold-400" />
            <h2 className="font-display text-xl font-bold text-white">
              Top 3 Serviços Mais Pedidos
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            {initialData.topServices.map((service, index) => {
              const barPct = Math.round((service.count / maxServiceCount) * 100);
              return (
                <div key={service.serviceId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/15 text-xs font-bold text-gold-300">
                        {index + 1}º
                      </span>
                      <div>
                        <p className="font-bold text-white">{service.serviceName}</p>
                        <p className="text-[11px] text-white/50">
                          Receita acumulada: {formatKz(service.totalKz)}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-white">{service.count} pedidos</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{ width: `${Math.max(barPct, 8)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-300"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pré-visualização e Exportação WhatsApp */}
      <section className="rounded-3xl border border-gold-500/25 bg-obsidian-900 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Relatório do Dia (Texto para WhatsApp)
            </h2>
            <p className="mt-0.5 text-xs text-white/55">
              Copie ou envie directamente para o grupo da gerência ou para o seu WhatsApp.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-gold-500/45 hover:text-gold-300"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copiado!' : 'Copiar Texto'}</span>
            </button>

            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-obsidian-950 transition"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Partilhar no WhatsApp</span>
            </a>
          </div>
        </div>

        <pre className="mt-4 whitespace-pre-wrap rounded-2xl border border-white/10 bg-obsidian-950 p-4 font-sans text-xs leading-relaxed text-white/85">
          {initialData.whatsappReportText}
        </pre>
      </section>
    </div>
  );
}
