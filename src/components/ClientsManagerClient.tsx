'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  Clock,
  MessageCircle,
  Phone,
  Scissors,
  Search,
  User,
  X,
} from 'lucide-react';
import { formatDatePtAo, formatKz } from '@/lib/format';
import type { AppointmentStatus, PaymentMethod } from '@/types/booking';
import type { ClientsListData, ClientSummary } from '@/types/management';

interface ClientsManagerClientProps {
  initialData: ClientsListData;
  initialOnlyInactive?: boolean;
}

const STATUS_LABELS: Record<AppointmentStatus, { label: string; className: string }> = {
  pendente: { label: 'Pendente', className: 'border-amber-500/40 bg-amber-500/10 text-amber-300' },
  confirmada: { label: 'Confirmada', className: 'border-sky-500/40 bg-sky-500/10 text-sky-300' },
  concluida: {
    label: 'Concluída',
    className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
  cancelada: { label: 'Cancelada', className: 'border-red-500/40 bg-red-500/10 text-red-300' },
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  dinheiro: 'Dinheiro',
  multicaixa_express: 'Multicaixa Express',
  tpa: 'TPA',
};

function buildWhatsappReconnectLink(client: ClientSummary): string {
  const digits = client.phone.replace(/\D/g, '');
  const fullPhone = digits.startsWith('244') ? digits : `244${digits}`;
  const firstName = client.name.trim().split(/\s+/)[0] || client.name;
  const message = `Olá ${firstName}, já faz tempo que não cortas, queres marcar?`;
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;
}

export function ClientsManagerClient({
  initialData,
  initialOnlyInactive = false,
}: ClientsManagerClientProps) {
  const [search, setSearch] = useState('');
  const [onlyInactive, setOnlyInactive] = useState(initialOnlyInactive);
  const [selectedClient, setSelectedClient] = useState<ClientSummary | null>(null);

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();
    const queryDigits = query.replace(/\D/g, '');

    return initialData.clients.filter((client) => {
      if (onlyInactive && !client.isInactive) return false;
      if (!query) return true;
      const matchesName = client.name.toLowerCase().includes(query);
      const matchesPhone =
        client.phone.toLowerCase().includes(query) ||
        (queryDigits.length > 0 && client.id.includes(queryDigits));
      return matchesName || matchesPhone;
    });
  }, [initialData.clients, search, onlyInactive]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            CRM & Fidelização
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Clientes da Barbearia
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Consulte histórico de cortes, total gasto em Kz e recupere clientes via WhatsApp.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyInactive(false)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              !onlyInactive
                ? 'border-gold-500 bg-gold-500/15 text-gold-300'
                : 'border-white/10 bg-obsidian-900 text-white/65 hover:text-white'
            }`}
          >
            Todos ({initialData.totalClients})
          </button>
          <button
            type="button"
            onClick={() => setOnlyInactive(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              onlyInactive
                ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                : 'border-white/10 bg-obsidian-900 text-white/65 hover:text-amber-200'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Sumidos &gt; 3 sem. ({initialData.inactiveClientsCount})</span>
          </button>
        </div>
      </div>

      {/* Barra de Pesquisa */}
      <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-obsidian-900 px-4 py-3.5 focus-within:border-gold-500">
        <Search className="h-4 w-4 text-gold-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar cliente por nome ou telefone (ex: Paulo ou 923)..."
          aria-label="Pesquisar cliente por nome ou telefone"
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="text-xs text-white/50 hover:text-white"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Lista de Clientes */}
      {filteredClients.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-obsidian-900/60 p-10 text-center">
          <p className="text-sm font-semibold text-white/75">
            Nenhum cliente encontrado com os filtros actuais.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredClients.map((client) => (
            <article
              key={client.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-obsidian-900 p-4 transition hover:border-gold-500/40 lg:flex-row lg:items-center"
            >
              <button
                type="button"
                onClick={() => setSelectedClient(client)}
                className="grid flex-1 grid-cols-2 gap-3 text-left sm:grid-cols-4 sm:items-center"
              >
                <div className="col-span-2 flex items-center gap-3 sm:col-span-1">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/35 bg-gold-500/10 text-gold-400">
                    <User className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{client.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-white/55">
                      <Phone className="h-3 w-3 text-gold-400" />
                      {client.phone}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/40">Última Visita</p>
                  <p className="mt-0.5 text-xs font-semibold text-white">{client.lastVisitDate}</p>
                  <span
                    className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      client.isInactive
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                        : 'border-white/10 bg-white/[0.04] text-white/60'
                    }`}
                  >
                    {client.daysSinceLastVisit === 0
                      ? 'Hoje'
                      : `Há ${client.daysSinceLastVisit} dias`}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/40">Total Cortes</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-white">
                    <Scissors className="h-3.5 w-3.5 text-gold-400" />
                    {client.totalCuts}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/40">Total Gasto</p>
                  <p className="mt-0.5 text-base font-bold text-gold-400">
                    {formatKz(client.totalSpentKz)}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 border-t border-white/10 pt-3 lg:border-t-0 lg:pt-0">
                <a
                  href={buildWhatsappReconnectLink(client)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 lg:flex-none"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => setSelectedClient(client)}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/[0.03] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:border-gold-500/45 hover:text-gold-300 lg:flex-none"
                >
                  <span>Histórico</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal de Histórico Completo do Cliente */}
      {selectedClient && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-sm"
        >
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-3xl border border-gold-500/40 bg-obsidian-900 shadow-gold">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 p-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
                  Histórico do Cliente
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  {selectedClient.name}
                </h2>
                <p className="mt-0.5 text-xs text-white/60">{selectedClient.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                aria-label="Fechar histórico"
                className="rounded-lg p-1 text-white/50 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 border-b border-white/10 bg-obsidian-950/60 px-6 py-4 text-center">
              <div>
                <p className="text-[11px] text-white/50">Total de Cortes</p>
                <p className="mt-1 text-lg font-bold text-white">{selectedClient.totalCuts}</p>
              </div>
              <div>
                <p className="text-[11px] text-white/50">Total Gasto</p>
                <p className="mt-1 text-lg font-bold text-gold-400">
                  {formatKz(selectedClient.totalSpentKz)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/50">Última Visita</p>
                <p className="mt-1 text-xs font-bold text-white">{selectedClient.lastVisitDate}</p>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/50">
                Marcações ({selectedClient.appointments.length})
              </p>

              {selectedClient.appointments.map((appt) => {
                const badge = STATUS_LABELS[appt.status] ?? STATUS_LABELS.pendente;
                return (
                  <div
                    key={appt.id}
                    className="rounded-2xl border border-white/10 bg-obsidian-950 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <CalendarDays className="h-3.5 w-3.5 text-gold-400" />
                        {formatDatePtAo(appt.date)}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-white/70">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-gold-400" />
                        {appt.time} · <strong className="text-white">{appt.serviceName}</strong> com{' '}
                        {appt.barberName}
                      </span>
                      <span className="font-bold text-gold-400">{formatKz(appt.priceKz)}</span>
                    </div>

                    {appt.paymentMethod && (
                      <p className="mt-1.5 text-[11px] text-white/45">
                        Pagamento: {PAYMENT_LABELS[appt.paymentMethod]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-white/10 p-5">
              <a
                href={buildWhatsappReconnectLink(selectedClient)}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-button inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold text-obsidian-950 transition"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Enviar Mensagem no WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                className="rounded-xl border border-white/15 px-4 py-3 text-xs font-semibold text-white/80 hover:text-white"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
