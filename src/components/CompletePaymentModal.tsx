'use client';

import { useState } from 'react';
import { Banknote, CheckCircle2, CreditCard, Smartphone, X } from 'lucide-react';
import { formatKz } from '@/lib/format';
import type { AppointmentRecord, PaymentMethod } from '@/types/booking';

interface CompletePaymentModalProps {
  appointment: AppointmentRecord | null;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (appointment: AppointmentRecord, paymentMethod: PaymentMethod) => void;
}

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  description: string;
  icon: typeof Banknote;
}[] = [
  {
    id: 'dinheiro',
    label: 'Dinheiro',
    description: 'Pagamento em numerário (Kwanzas)',
    icon: Banknote,
  },
  {
    id: 'multicaixa_express',
    label: 'Multicaixa Express',
    description: 'Transferência / referência via app Express',
    icon: Smartphone,
  },
  {
    id: 'tpa',
    label: 'TPA',
    description: 'Cartão Multicaixa no terminal físico',
    icon: CreditCard,
  },
];

export function CompletePaymentModal({
  appointment,
  submitting,
  onClose,
  onConfirm,
}: CompletePaymentModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('dinheiro');

  if (!appointment) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-3xl border border-gold-500/40 bg-obsidian-900 p-6 shadow-gold">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
              Concluir Atendimento
            </p>
            <h2 id="payment-modal-title" className="mt-1 font-display text-xl font-bold text-white">
              Escolher Forma de Pagamento
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1 text-white/50 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Resumo do atendimento */}
        <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-obsidian-950 px-4 py-3 text-xs">
          <div>
            <p className="font-bold text-white">{appointment.customerName}</p>
            <p className="mt-0.5 text-white/55">
              {appointment.serviceName} · {appointment.time}
            </p>
          </div>
          <span className="text-base font-bold text-gold-400">
            {formatKz(appointment.priceKz)}
          </span>
        </div>

        {/* Opções de pagamento */}
        <div className="mt-4 space-y-2.5">
          {PAYMENT_OPTIONS.map((option) => {
            const active = selectedMethod === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setSelectedMethod(option.id)}
                className={`flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-gold-500 bg-gold-500/15 shadow-gold'
                    : 'border-white/10 bg-obsidian-950/80 hover:border-gold-500/40'
                }`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    active
                      ? 'border-gold-400 bg-gold-500 text-obsidian-950'
                      : 'border-white/10 bg-white/[0.04] text-gold-400'
                  }`}
                >
                  <option.icon className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-bold text-white">{option.label}</p>
                  <p className="text-xs text-white/55">{option.description}</p>
                </div>
                <span
                  className={`h-4 w-4 rounded-full border-2 ${
                    active ? 'border-gold-400 bg-gold-400' : 'border-white/30'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/80 hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onConfirm(appointment, selectedMethod)}
            className="gold-button inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-obsidian-950 shadow-gold transition disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{submitting ? 'A concluir...' : 'Concluir e Registar no Caixa'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
