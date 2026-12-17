'use client';

import { useCallback, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Send,
} from 'lucide-react';
import { formatDatePtAo, formatKz } from '@/lib/format';
import type { RemindersData } from '@/types/management';

interface RemindersClientProps {
  initialData: RemindersData;
}

export function RemindersClient({ initialData }: RemindersClientProps) {
  const [data, setData] = useState<RemindersData>(initialData);
  const [selectedDate, setSelectedDate] = useState<string>(initialData.date);
  const [loading, setLoading] = useState(false);
  const [showBatchQueue, setShowBatchQueue] = useState(false);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [copiedLinks, setCopiedLinks] = useState(false);

  const loadReminders = useCallback(async (date: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/reminders?date=${encodeURIComponent(date)}`, {
        cache: 'no-store',
      });
      if (response.ok) {
        const next = (await response.json()) as RemindersData;
        setData(next);
        setShowBatchQueue(false);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  function markAsSent(appointmentId: string) {
    setSentIds((prev) => ({ ...prev, [appointmentId]: true }));
  }

  async function handleCopyAllLinks() {
    const text = data.reminders
      .map(
        (item, index) =>
          `${index + 1}. ${item.customerName} (${item.time} - ${item.serviceName}): ${item.whatsappUrl}`
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLinks(true);
      setTimeout(() => setCopiedLinks(false), 2500);
    } catch {
      setCopiedLinks(false);
    }
  }

  const sentCount = data.reminders.filter((r) => sentIds[r.appointmentId]).length;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Fidelização & Anti-Faltas
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Lembretes WhatsApp (Amanhã)
          </h1>
          <p className="mt-1 text-sm text-white/60">
            {formatDatePtAo(data.date)} · {data.reminders.length}{' '}
            {data.reminders.length === 1 ? 'marcação agendada' : 'marcações agendadas'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-obsidian-900 px-3 py-2">
            <CalendarDays className="h-4 w-4 text-gold-400" />
            <input
              type="date"
              value={selectedDate}
              aria-label="Seleccionar data dos lembretes"
              onChange={(e) => {
                const nextDate = e.target.value;
                setSelectedDate(nextDate);
                loadReminders(nextDate);
              }}
              className="bg-transparent text-xs font-semibold text-white outline-none [color-scheme:dark]"
            />
          </div>

          <button
            type="button"
            onClick={() => loadReminders(selectedDate)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:border-gold-500/45 hover:text-gold-300 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          {data.reminders.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBatchQueue((prev) => !prev)}
              className="gold-button inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-obsidian-950 shadow-gold transition"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Enviar para Todos de Amanhã</span>
            </button>
          )}
        </div>
      </div>

      {/* Painel de Envio em Fila (um por um) */}
      {showBatchQueue && data.reminders.length > 0 && (
        <section className="rounded-3xl border border-gold-500/45 bg-obsidian-900 p-5 shadow-gold sm:p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
                Envio Sequencial (1 por 1)
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-white">
                Lista de Links WhatsApp ({sentCount}/{data.reminders.length} enviados)
              </h2>
              <p className="mt-0.5 text-xs text-white/55">
                Clique em cada botão abaixo pela ordem para abrir o WhatsApp com a mensagem já
                pronta.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyAllLinks}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-white transition hover:border-gold-500/45 hover:text-gold-300"
            >
              {copiedLinks ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedLinks ? 'Links copiados!' : 'Copiar Todos os Links'}</span>
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {data.reminders.map((item, idx) => {
              const alreadySent = Boolean(sentIds[item.appointmentId]);
              return (
                <div
                  key={item.appointmentId}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-obsidian-950 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        alreadySent
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-gold-500/15 text-gold-300'
                      }`}
                    >
                      {alreadySent ? <Check className="h-4 w-4" /> : idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">
                        {item.customerName}{' '}
                        <span className="font-mono text-xs text-gold-300">({item.time})</span>
                      </p>
                      <p className="text-xs text-white/55">
                        {item.serviceName} · {item.barberName} · {item.customerPhone}
                      </p>
                    </div>
                  </div>

                  <a
                    href={item.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => markAsSent(item.appointmentId)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                      alreadySent
                        ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                        : 'bg-emerald-600 text-white hover:bg-emerald-500'
                    }`}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{alreadySent ? 'Reenviar WhatsApp' : `Abrir WhatsApp #${idx + 1}`}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Lista de Marcações de Amanhã */}
      <section className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-white/10 pb-4">
          <Bell className="h-4 w-4 text-gold-400" />
          <h2 className="font-display text-xl font-bold text-white">
            Marcações de Amanhã ({data.reminders.length})
          </h2>
        </div>

        {data.reminders.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-white/10 bg-obsidian-950/60 p-10 text-center">
            <p className="text-sm font-semibold text-white/75">
              Sem marcações agendadas para esta data.
            </p>
            <p className="mt-1 text-xs text-white/45">
              Assim que um cliente marcar para amanhã, o lembrete automático aparecerá aqui.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {data.reminders.map((item) => {
              const alreadySent = Boolean(sentIds[item.appointmentId]);
              return (
                <article
                  key={item.appointmentId}
                  className="rounded-2xl border border-white/10 bg-obsidian-950/90 p-4 transition hover:border-gold-500/30"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="flex flex-wrap items-center gap-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/35 bg-gold-500/10 px-3 py-1.5 font-mono text-sm font-bold text-gold-300">
                        <Clock className="h-3.5 w-3.5" />
                        {item.time}
                      </span>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-white">{item.customerName}</p>
                          {item.paymentStatus === 'pago' && (
                            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                              Pago Online
                            </span>
                          )}
                          {alreadySent && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Lembrete enviado
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-white/55">
                          {item.serviceName} ·{' '}
                          <strong className="text-gold-400">{formatKz(item.priceKz)}</strong> ·{' '}
                          {item.barberName} · {item.customerPhone}
                        </p>
                      </div>
                    </div>

                    <a
                      href={item.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => markAsSent(item.appointmentId)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Enviar Lembrete</span>
                    </a>
                  </div>

                  {/* Pré-visualização da mensagem pronta */}
                  <p className="mt-3 rounded-xl border border-white/5 bg-white/[0.02] px-3.5 py-2.5 text-xs italic text-white/60">
                    &ldquo;{item.whatsappMessage}&rdquo;
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
