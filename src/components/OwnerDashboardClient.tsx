'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Filter,
  RefreshCw,
  Scissors,
  Users,
  XCircle,
} from 'lucide-react';
import { CompletePaymentModal } from '@/components/CompletePaymentModal';
import { formatDatePtAo, formatKz } from '@/lib/format';
import type { AppointmentRecord, AppointmentStatus, PaymentMethod } from '@/types/booking';
import type { DashboardData } from '@/types/management';

interface OwnerDashboardClientProps {
  initialData: DashboardData;
}

const STATUS_BADGES: Record<AppointmentStatus, { label: string; className: string }> = {
  pendente: {
    label: 'Pendente',
    className: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
  confirmada: {
    label: 'Confirmada',
    className: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  concluida: {
    label: 'Concluída',
    className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
  cancelada: {
    label: 'Cancelada',
    className: 'border-red-500/40 bg-red-500/10 text-red-300',
  },
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  dinheiro: 'Dinheiro',
  multicaixa_express: 'Multicaixa Express',
  tpa: 'TPA',
};

export function OwnerDashboardClient({ initialData }: OwnerDashboardClientProps) {
  const [data, setData] = useState<DashboardData>(initialData);
  const [selectedDate, setSelectedDate] = useState<string>(initialData.date);
  const [barberFilter, setBarberFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [loading, setLoading] = useState<boolean>(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [completingAppointment, setCompletingAppointment] = useState<AppointmentRecord | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (date: string, barberId: string, status: string) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ date, barberId, status });
        const response = await fetch(`/api/admin/dashboard?${params.toString()}`, {
          cache: 'no-store',
        });
        if (response.ok) {
          const next = (await response.json()) as DashboardData;
          setData(next);
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  async function handleStatusChange(
    appointmentId: string,
    nextStatus: AppointmentStatus,
    paymentMethod?: PaymentMethod
  ) {
    setUpdatingId(appointmentId);
    setToast(null);
    try {
      const response = await fetch(`/api/admin/appointments/${appointmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, paymentMethod }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setToast(payload.error || 'Erro ao actualizar a marcação.');
        return;
      }

      if (nextStatus === 'concluida') {
        const methodText = paymentMethod ? ` (${PAYMENT_LABELS[paymentMethod]})` : '';
        setToast(
          payload.cashAddedKz > 0
            ? `Marcação concluída! +${formatKz(payload.cashAddedKz)}${methodText} registados no caixa do dia.`
            : 'Marcação marcada como concluída.'
        );
      } else if (nextStatus === 'confirmada') {
        setToast('Marcação confirmada com sucesso.');
      } else if (nextStatus === 'cancelada') {
        setToast('Marcação cancelada. O horário ficou novamente disponível.');
      }

      setCompletingAppointment(null);
      await loadDashboard(selectedDate, barberFilter, statusFilter);
    } finally {
      setUpdatingId(null);
    }
  }

  const inactiveCount = data.metrics.inactiveClientsCount;

  return (
    <div className="space-y-6">
      {/* Título e Controlo de Data */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Painel do Dono
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Dashboard & Caixa do Dia
          </h1>
          <p className="mt-1 text-sm text-white/60">{formatDatePtAo(data.date)}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-obsidian-900 px-3 py-2">
            <CalendarDays className="h-4 w-4 text-gold-400" />
            <input
              type="date"
              value={selectedDate}
              aria-label="Seleccionar data"
              onChange={(e) => {
                const nextDate = e.target.value;
                setSelectedDate(nextDate);
                loadDashboard(nextDate, barberFilter, statusFilter);
              }}
              className="bg-transparent text-xs font-semibold text-white outline-none [color-scheme:dark]"
            />
          </div>

          <button
            type="button"
            onClick={() => loadDashboard(selectedDate, barberFilter, statusFilter)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/35 bg-gold-500/10 px-3.5 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {/* Aviso de Clientes Sumidos (> 3 semanas sem cortar) */}
      {inactiveCount > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/45 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-amber-200">
                {inactiveCount === 1
                  ? '1 cliente não corta há mais de 3 semanas'
                  : `${inactiveCount} clientes não cortam há mais de 3 semanas`}
              </p>
              <p className="mt-0.5 text-xs text-amber-100/75">
                Recupere estes clientes enviando uma mensagem rápida no WhatsApp.
              </p>
            </div>
          </div>

          <Link
            href="/clientes?filtro=sumidos"
            className="gold-button inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-obsidian-950 transition"
          >
            <span>Ver lista de clientes</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Notificação de Caixa / Acção */}
      {toast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-gold-500/40 bg-gold-500/10 px-4 py-3 text-xs font-medium text-gold-100 sm:text-sm"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-gold-300 hover:text-white"
          >
            Fechar
          </button>
        </div>
      )}

      {/* 4 KPI Cards no topo */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Link
          href="/caixa"
          className="rounded-2xl border border-gold-500/40 bg-obsidian-900 p-4 shadow-gold transition hover:border-gold-400 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/60">Faturação Hoje</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold-500/15 text-gold-400">
              <Banknote className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-xl font-bold text-gold-400 sm:text-2xl">
            {formatKz(data.metrics.revenueTodayKz)}
          </p>
          <p className="mt-1 text-[11px] text-white/45">Abrir fecho de caixa →</p>
        </Link>

        <div className="rounded-2xl border border-white/10 bg-obsidian-900 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/60">Cortes Hoje</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-gold-400">
              <Scissors className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {data.metrics.cutsToday}
            <span className="ml-1.5 text-xs font-normal text-white/45">
              / {data.metrics.totalAppointmentsToday} agend.
            </span>
          </p>
          <p className="mt-1 text-[11px] text-white/45">Atendimentos concluídos</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-obsidian-900 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/60">Marcações Pendentes</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {data.metrics.pendingCount}
          </p>
          <p className="mt-1 text-[11px] text-white/45">A aguardar conclusão</p>
        </div>

        <Link
          href="/clientes"
          className="rounded-2xl border border-white/10 bg-obsidian-900 p-4 transition hover:border-gold-500/35 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/60">Clientes Totais</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/[0.06] text-gold-400">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
            {data.metrics.totalClients}
          </p>
          <p className="mt-1 text-[11px] text-white/45">Ver histórico de clientes →</p>
        </Link>
      </section>

      {/* Filtros por Barbeiro e por Status */}
      <section className="rounded-2xl border border-white/10 bg-obsidian-900 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-400">
            <Filter className="h-4 w-4" />
            <span>Marcações do Dia ({data.appointments.length})</span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              aria-label="Filtrar por barbeiro"
              value={barberFilter}
              onChange={(e) => {
                const nextBarber = e.target.value;
                setBarberFilter(nextBarber);
                loadDashboard(selectedDate, nextBarber, statusFilter);
              }}
              className="rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-xs font-semibold text-white outline-none focus:border-gold-500"
            >
              <option value="todos">Todos os barbeiros</option>
              {data.barbers.map((barber) => (
                <option key={barber.id} value={barber.id}>
                  {barber.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => {
                const nextStatus = e.target.value;
                setStatusFilter(nextStatus);
                loadDashboard(selectedDate, barberFilter, nextStatus);
              }}
              className="rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-xs font-semibold text-white outline-none focus:border-gold-500"
            >
              <option value="todos">Todos os estados</option>
              <option value="pendente">Pendente</option>
              <option value="confirmada">Confirmada</option>
              <option value="concluida">Concluída</option>
              <option value="cancelada">Cancelada</option>
            </select>
          </div>
        </div>

        {/* Lista vazia */}
        {data.appointments.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-obsidian-950/60 p-10 text-center">
            <p className="text-sm font-semibold text-white/75">
              Nenhuma marcação encontrada para estes filtros.
            </p>
            <p className="mt-1 text-xs text-white/45">
              As novas marcações feitas em /barbearia/[nome] aparecem aqui automaticamente.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {data.appointments.map((appt) => {
              const badge = STATUS_BADGES[appt.status] ?? STATUS_BADGES.pendente;
              const isBusy = updatingId === appt.id;

              return (
                <article
                  key={appt.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-obsidian-950/80 p-4 transition hover:border-gold-500/30 lg:flex-row lg:items-center"
                >
                  <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-5 sm:items-center">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/30 bg-gold-500/10 px-2.5 py-1 font-mono text-sm font-bold text-gold-300">
                        <Clock className="h-3.5 w-3.5" />
                        {appt.time}
                      </span>
                    </div>

                    <div className="col-span-1 sm:col-span-1">
                      <p className="text-sm font-bold text-white">{appt.customerName}</p>
                      <p className="text-xs text-white/50">{appt.customerPhone}</p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-white/90">{appt.serviceName}</p>
                      <p className="text-xs font-bold text-gold-400">{formatKz(appt.priceKz)}</p>
                    </div>

                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-white/40">Barbeiro</p>
                      <p className="text-xs font-semibold text-white">{appt.barberName}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {appt.paymentStatus === 'pago' && (
                        <span className="inline-flex rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Pago Online
                        </span>
                      )}
                      {appt.status === 'concluida' && appt.paymentMethod && (
                        <span className="inline-flex rounded-full border border-gold-500/30 bg-gold-500/10 px-2 py-0.5 text-[10px] font-semibold text-gold-300">
                          {PAYMENT_LABELS[appt.paymentMethod]}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Botões de Acção: Confirmar / Concluir / Cancelar */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 lg:border-t-0 lg:pt-0">
                    <button
                      type="button"
                      disabled={
                        isBusy ||
                        appt.status === 'confirmada' ||
                        appt.status === 'concluida' ||
                        appt.status === 'cancelada'
                      }
                      onClick={() => handleStatusChange(appt.id, 'confirmada')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-35 lg:flex-none"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Confirmar</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || appt.status === 'concluida' || appt.status === 'cancelada'}
                      onClick={() => setCompletingAppointment(appt)}
                      className="gold-button inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-obsidian-950 transition disabled:cursor-not-allowed disabled:opacity-35 lg:flex-none"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Concluir</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || appt.status === 'cancelada' || appt.status === 'concluida'}
                      onClick={() => handleStatusChange(appt.id, 'cancelada')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-35 lg:flex-none"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <CompletePaymentModal
        appointment={completingAppointment}
        submitting={Boolean(completingAppointment && updatingId === completingAppointment.id)}
        onClose={() => setCompletingAppointment(null)}
        onConfirm={(appt, method) => handleStatusChange(appt.id, 'concluida', method)}
      />
    </div>
  );
}
