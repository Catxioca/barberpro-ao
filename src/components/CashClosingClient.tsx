'use client';

import { useCallback, useState } from 'react';
import {
  Banknote,
  CalendarDays,
  CreditCard,
  Globe,
  Receipt,
  RefreshCw,
  Scissors,
  Smartphone,
  Store,
  Wallet,
} from 'lucide-react';
import { formatDatePtAo, formatKz } from '@/lib/format';
import type { PaymentMethod } from '@/types/booking';
import type { CashClosingData } from '@/types/management';

interface CashClosingClientProps {
  initialData: CashClosingData;
}

const METHOD_META: Record<
  PaymentMethod,
  { label: string; icon: typeof Banknote; badgeClass: string }
> = {
  dinheiro: {
    label: 'Dinheiro',
    icon: Banknote,
    badgeClass: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  },
  multicaixa_express: {
    label: 'Multicaixa Express',
    icon: Smartphone,
    badgeClass: 'border-gold-500/40 bg-gold-500/10 text-gold-300',
  },
  tpa: {
    label: 'TPA',
    icon: CreditCard,
    badgeClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
  },
};

export function CashClosingClient({ initialData }: CashClosingClientProps) {
  const [data, setData] = useState<CashClosingData>(initialData);
  const [selectedDate, setSelectedDate] = useState(initialData.date);
  const [loading, setLoading] = useState(false);

  const loadCash = useCallback(async (date: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/cash?date=${encodeURIComponent(date)}`, {
        cache: 'no-store',
      });
      if (response.ok) {
        const next = (await response.json()) as CashClosingData;
        setData(next);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Controlo Financeiro
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Fecho de Caixa do Dia
          </h1>
          <p className="mt-1 text-sm text-white/60">{formatDatePtAo(data.date)}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-obsidian-900 px-3 py-2">
            <CalendarDays className="h-4 w-4 text-gold-400" />
            <input
              type="date"
              value={selectedDate}
              aria-label="Seleccionar data do fecho de caixa"
              onChange={(e) => {
                const nextDate = e.target.value;
                setSelectedDate(nextDate);
                loadCash(nextDate);
              }}
              className="bg-transparent text-xs font-semibold text-white outline-none [color-scheme:dark]"
            />
          </div>

          <button
            type="button"
            onClick={() => loadCash(selectedDate)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/35 bg-gold-500/10 px-3.5 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {/* Total Geral + Formas de Pagamento */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="rounded-3xl border border-gold-500/50 bg-obsidian-900 p-5 shadow-gold">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gold-300">
              Total Faturado Hoje
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-500/15 text-gold-400">
              <Wallet className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 text-3xl font-bold text-gold-400">
            {formatKz(data.totalRevenueKz)}
          </p>
          <p className="mt-1 text-xs text-white/55">
            {data.totalPayments} {data.totalPayments === 1 ? 'pagamento' : 'pagamentos'} registados
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-300">
              <Globe className="h-3 w-3" />
              Online: {formatKz(data.onlineRevenueKz)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 font-semibold text-white/75">
              <Store className="h-3 w-3" />
              Local: {formatKz(data.localRevenueKz)}
            </span>
          </div>
        </div>

        {data.byPaymentMethod.map((item) => {
          const meta = METHOD_META[item.method];
          const Icon = meta.icon;
          const pct =
            data.totalRevenueKz > 0
              ? Math.round((item.totalKz / data.totalRevenueKz) * 100)
              : 0;

          return (
            <div
              key={item.method}
              className="rounded-3xl border border-white/10 bg-obsidian-900 p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white/70">{meta.label}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-gold-400">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-4 text-2xl font-bold text-white">{formatKz(item.totalKz)}</p>
              <p className="mt-1 text-xs text-white/50">
                {item.count} {item.count === 1 ? 'registo' : 'registos'} · {pct}% do dia
              </p>
            </div>
          );
        })}
      </section>

      {/* Total por Barbeiro */}
      <section className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-white/10 pb-4">
          <Scissors className="h-4 w-4 text-gold-400" />
          <h2 className="font-display text-xl font-bold text-white">Total por Barbeiro</h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {data.byBarber.map((barber) => (
            <div
              key={barber.barberId}
              className="rounded-2xl border border-white/10 bg-obsidian-950/90 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-white">{barber.barberName}</p>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-white/65">
                  {barber.count} {barber.count === 1 ? 'corte' : 'cortes'}
                </span>
              </div>
              <p className="mt-3 text-xl font-bold text-gold-400">{formatKz(barber.totalKz)}</p>
              <div className="mt-3 space-y-1 border-t border-white/10 pt-2.5 text-[11px] text-white/55">
                <div className="flex justify-between">
                  <span>Dinheiro</span>
                  <span className="font-semibold text-white/80">
                    {formatKz(barber.dinheiroKz)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Multicaixa Express</span>
                  <span className="font-semibold text-white/80">
                    {formatKz(barber.multicaixaExpressKz)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>TPA</span>
                  <span className="font-semibold text-white/80">{formatKz(barber.tpaKz)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Lista de Todos os Pagamentos do Dia */}
      <section className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-gold-400" />
            <h2 className="font-display text-xl font-bold text-white">
              Pagamentos do Dia ({data.payments.length})
            </h2>
          </div>
        </div>

        {data.payments.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-white/10 bg-obsidian-950/60 p-8 text-center">
            <p className="text-sm font-semibold text-white/75">
              Ainda não existem pagamentos registados nesta data.
            </p>
            <p className="mt-1 text-xs text-white/45">
              Ao concluir uma marcação no Dashboard ou na Minha Agenda, o pagamento entra aqui
              automaticamente.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {data.payments.map((payment) => {
              const meta = METHOD_META[payment.paymentMethod] ?? METHOD_META.dinheiro;
              return (
                <div
                  key={payment.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-obsidian-950/85 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-white">{payment.description}</p>
                    <p className="mt-0.5 text-xs text-white/55">
                      {payment.entryTime ? `${payment.entryTime} · ` : ''}
                      Barbeiro: <strong className="text-white/85">{payment.barberName}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                        payment.paymentChannel === 'online'
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/15 bg-white/[0.05] text-white/75'
                      }`}
                    >
                      {payment.paymentChannel === 'online' ? (
                        <>
                          <Globe className="h-3 w-3" />
                          <span>Online</span>
                        </>
                      ) : (
                        <>
                          <Store className="h-3 w-3" />
                          <span>No Local</span>
                        </>
                      )}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-base font-bold text-gold-400">
                      {formatKz(payment.amountKz)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
