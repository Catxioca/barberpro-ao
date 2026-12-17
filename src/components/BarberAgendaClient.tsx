'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Lock,
  RefreshCw,
  CalendarOff,
  Unlock,
  XCircle,
} from 'lucide-react';
import { CompletePaymentModal } from '@/components/CompletePaymentModal';
import { formatDatePtAo, formatKz, generateTimeSlots } from '@/lib/format';
import type { AppointmentRecord, AppointmentStatus, PaymentMethod } from '@/types/booking';
import type { BarberAgendaData, BlockReason } from '@/types/management';

interface BarberAgendaClientProps {
  initialData: BarberAgendaData;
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

export function BarberAgendaClient({ initialData }: BarberAgendaClientProps) {
  const [data, setData] = useState<BarberAgendaData>(initialData);
  const [selectedDate, setSelectedDate] = useState<string>(initialData.date);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [completingAppointment, setCompletingAppointment] = useState<AppointmentRecord | null>(
    null
  );

  const [blockReason, setBlockReason] = useState<BlockReason>('almoco');
  const [selectedBlockSlots, setSelectedBlockSlots] = useState<string[]>([]);
  const [blocking, setBlocking] = useState(false);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const allSlots = useMemo(() => generateTimeSlots(8, 20, 30), []);

  const occupiedByAppointment = useMemo(
    () =>
      new Set(
        data.appointments
          .filter((a) => a.status !== 'cancelada')
          .map((a) => a.time)
      ),
    [data.appointments]
  );

  const blockedSlotMap = useMemo(() => {
    const map = new Map<string, (typeof data.blocks)[number]>();
    data.blocks.forEach((b) => map.set(b.time, b));
    return map;
  }, [data]);

  const loadAgenda = useCallback(async (date: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/barber/agenda?date=${encodeURIComponent(date)}`, {
        cache: 'no-store',
      });
      if (response.ok) {
        const next = (await response.json()) as BarberAgendaData;
        setData(next);
      }
    } finally {
      setLoading(false);
    }
  }, []);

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
        setToast(payload.error || 'Erro ao actualizar marcação.');
        return;
      }

      if (nextStatus === 'concluida') {
        const methodLabels: Record<PaymentMethod, string> = {
          dinheiro: 'Dinheiro',
          multicaixa_express: 'Multicaixa Express',
          tpa: 'TPA',
        };
        const methodText = paymentMethod ? ` (${methodLabels[paymentMethod]})` : '';
        setToast(
          payload.cashAddedKz > 0
            ? `Corte concluído! +${formatKz(payload.cashAddedKz)}${methodText} registados no caixa do dia.`
            : 'Marcação marcada como concluída.'
        );
      } else if (nextStatus === 'confirmada') {
        setToast('Marcação confirmada.');
      } else if (nextStatus === 'cancelada') {
        setToast('Marcação cancelada. O horário ficou livre.');
      }

      setCompletingAppointment(null);
      await loadAgenda(selectedDate);
    } finally {
      setUpdatingId(null);
    }
  }

  function toggleSlotSelection(slot: string) {
    setSelectedBlockSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  }

  async function handleBlockSlots(timesOverride?: string[], reasonOverride?: BlockReason) {
    const targetTimes = timesOverride ?? selectedBlockSlots;
    const targetReason = reasonOverride ?? blockReason;

    if (targetTimes.length === 0) {
      setToast('Seleccione pelo menos um horário para bloquear.');
      return;
    }

    setBlocking(true);
    setToast(null);
    try {
      const response = await fetch('/api/barber/blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate,
          times: targetTimes,
          reason: targetReason,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setToast(payload.error || 'Não foi possível bloquear o horário.');
        return;
      }

      setSelectedBlockSlots([]);
      const label = targetReason === 'almoco' ? 'Almoço' : 'Folga';
      setToast(
        `${targetTimes.length} horário(s) bloqueado(s) como ${label}. Já aparece como Ocupado na página pública.`
      );
      await loadAgenda(selectedDate);
    } finally {
      setBlocking(false);
    }
  }

  async function handleUnblock(blockId: string) {
    setUnblockingId(blockId);
    setToast(null);
    try {
      const response = await fetch(`/api/barber/blocks/${blockId}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setToast('Horário desbloqueado e disponível novamente para marcações.');
        await loadAgenda(selectedDate);
      }
    } finally {
      setUnblockingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Barbeiro */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Agenda do Barbeiro
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Olá, {data.barber.name}
          </h1>
          <p className="mt-1 text-sm text-white/60">
            {data.barber.specialty} · {formatDatePtAo(data.date)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-obsidian-900 px-3 py-2">
            <CalendarDays className="h-4 w-4 text-gold-400" />
            <input
              type="date"
              value={selectedDate}
              aria-label="Seleccionar data da agenda"
              onChange={(e) => {
                const nextDate = e.target.value;
                setSelectedDate(nextDate);
                setSelectedBlockSlots([]);
                loadAgenda(nextDate);
              }}
              className="bg-transparent text-xs font-semibold text-white outline-none [color-scheme:dark]"
            />
          </div>

          <button
            type="button"
            onClick={() => loadAgenda(selectedDate)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/35 bg-gold-500/10 px-3.5 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {/* 3 Mini-Cards de Resumo */}
      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-gold-500/35 bg-obsidian-900 p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/60">
            <Banknote className="h-3.5 w-3.5 text-gold-400" />
            <span>Faturação Hoje</span>
          </p>
          <p className="mt-2 text-lg font-bold text-gold-400 sm:text-2xl">
            {formatKz(data.revenueTodayKz)}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-obsidian-900 p-4">
          <p className="text-[11px] font-semibold text-white/60">Concluídos</p>
          <p className="mt-2 text-lg font-bold text-white sm:text-2xl">{data.completedToday}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-obsidian-900 p-4">
          <p className="text-[11px] font-semibold text-white/60">Por Atender</p>
          <p className="mt-2 text-lg font-bold text-amber-300 sm:text-2xl">{data.pendingToday}</p>
        </div>
      </section>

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

      {/* As Minhas Marcações do Dia (ordenadas por hora) */}
      <section className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Minhas Marcações ({data.appointments.length})
            </h2>
            <p className="mt-0.5 text-xs text-white/55">
              Ordenadas por hora · apenas marcações atribuídas a si
            </p>
          </div>
        </div>

        {data.appointments.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-white/10 bg-obsidian-950/60 p-8 text-center">
            <p className="text-sm font-semibold text-white/75">
              Sem marcações agendadas para esta data.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {data.appointments.map((appt) => {
              const badge = STATUS_BADGES[appt.status] ?? STATUS_BADGES.pendente;
              const isBusy = updatingId === appt.id;

              return (
                <article
                  key={appt.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-obsidian-950/85 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/35 bg-gold-500/10 px-3 py-1.5 font-mono text-sm font-bold text-gold-300">
                      <Clock className="h-3.5 w-3.5" />
                      {appt.time}
                    </span>

                    <div>
                      <p className="text-sm font-bold text-white">{appt.customerName}</p>
                      <p className="text-xs text-white/55">
                        {appt.serviceName} ·{' '}
                        <strong className="text-gold-400">{formatKz(appt.priceKz)}</strong> ·{' '}
                        {appt.customerPhone}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        isBusy ||
                        appt.status === 'confirmada' ||
                        appt.status === 'concluida' ||
                        appt.status === 'cancelada'
                      }
                      onClick={() => handleStatusChange(appt.id, 'confirmada')}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20 disabled:opacity-35 sm:flex-none"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Confirmar</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || appt.status === 'concluida' || appt.status === 'cancelada'}
                      onClick={() => setCompletingAppointment(appt)}
                      className="gold-button inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold text-obsidian-950 transition disabled:opacity-35 sm:flex-none"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Concluir</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || appt.status === 'cancelada' || appt.status === 'concluida'}
                      onClick={() => handleStatusChange(appt.id, 'cancelada')}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-35 sm:flex-none"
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

      {/* Bloquear Horários: Almoço / Folga */}
      <section className="rounded-3xl border border-gold-500/25 bg-obsidian-900 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Bloquear Horário (Almoço / Folga)
            </h2>
            <p className="mt-0.5 text-xs text-white/55">
              Horários bloqueados ficam imediatamente marcados como <strong>Ocupado</strong> na
              página pública.
            </p>
          </div>

          {/* Selector de Motivo */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBlockReason('almoco')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                blockReason === 'almoco'
                  ? 'border-gold-500 bg-gold-500/15 text-gold-300'
                  : 'border-white/10 bg-obsidian-950 text-white/65'
              }`}
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>Almoço</span>
            </button>

            <button
              type="button"
              onClick={() => setBlockReason('folga')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                blockReason === 'folga'
                  ? 'border-gold-500 bg-gold-500/15 text-gold-300'
                  : 'border-white/10 bg-obsidian-950 text-white/65'
              }`}
            >
              <CalendarOff className="h-3.5 w-3.5" />
              <span>Folga</span>
            </button>
          </div>
        </div>

        {/* Atalhos rápidos */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-white/50">Atalhos rápidos:</span>
          <button
            type="button"
            disabled={blocking}
            onClick={() => handleBlockSlots(['12:30', '13:00'], 'almoco')}
            className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/80 transition hover:border-gold-500/50 hover:text-gold-300"
          >
            Almoço 12:30 – 13:30
          </button>
          <button
            type="button"
            disabled={blocking}
            onClick={() => handleBlockSlots(['13:00', '13:30'], 'almoco')}
            className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/80 transition hover:border-gold-500/50 hover:text-gold-300"
          >
            Almoço 13:00 – 14:00
          </button>
          <button
            type="button"
            disabled={blocking}
            onClick={() => {
              const freeSlots = allSlots.filter(
                (slot) => !occupiedByAppointment.has(slot) && !blockedSlotMap.has(slot)
              );
              handleBlockSlots(freeSlots, 'folga');
            }}
            className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
          >
            Marcar Folga (horários livres do dia)
          </button>
        </div>

        {/* Grelha de Horários 08:00 - 19:30 */}
        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6 md:grid-cols-8">
          {allSlots.map((slot) => {
            const hasAppointment = occupiedByAppointment.has(slot);
            const activeBlock = blockedSlotMap.get(slot);
            const isSelected = selectedBlockSlots.includes(slot);

            if (activeBlock) {
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={unblockingId === activeBlock.id}
                  onClick={() => handleUnblock(activeBlock.id)}
                  title="Clique para desbloquear"
                  className="flex flex-col items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 px-2 py-2.5 text-xs font-semibold text-amber-200 transition hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-200"
                >
                  <span>{slot}</span>
                  <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px]">
                    <Unlock className="h-2.5 w-2.5" />
                    {activeBlock.reason === 'almoco' ? 'Almoço' : 'Folga'}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={slot}
                type="button"
                disabled={hasAppointment}
                onClick={() => toggleSlotSelection(slot)}
                className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
                  hasAppointment
                    ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-white/30'
                    : isSelected
                    ? 'border-gold-400 bg-gold-500 text-obsidian-950 shadow-gold'
                    : 'border-white/10 bg-obsidian-950 text-white hover:border-gold-500/50'
                }`}
              >
                <span>{slot}</span>
                {hasAppointment && <span className="mt-0.5 text-[10px]">Cliente</span>}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-col items-stretch justify-between gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center">
          <p className="text-xs text-white/55">
            {selectedBlockSlots.length > 0
              ? `${selectedBlockSlots.length} horário(s) seleccionado(s) para bloquear como ${
                  blockReason === 'almoco' ? 'Almoço' : 'Folga'
                }.`
              : 'Clique nos horários livres acima para bloquear ou num horário bloqueado para libertar.'}
          </p>

          <button
            type="button"
            disabled={blocking || selectedBlockSlots.length === 0}
            onClick={() => handleBlockSlots()}
            className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-obsidian-950 transition disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>
              {blocking
                ? 'A bloquear...'
                : `Bloquear como ${blockReason === 'almoco' ? 'Almoço' : 'Folga'}`}
            </span>
          </button>
        </div>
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
