'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  MessageCircle,
  Phone,
  RefreshCw,
  Scissors,
  Smartphone,
  Sparkles,
  Store,
  User,
  UserCheck,
} from 'lucide-react';
import {
  formatDatePtAo,
  formatKz,
  generateTimeSlots,
  getNextDays,
  isSlotInPastForLuanda,
  isValidAngolaPhone,
  normalizeAngolaPhone,
} from '@/lib/format';
import type {
  AppointmentRecord,
  AvailabilityResponse,
  BarbershopProfile,
} from '@/types/booking';

interface BookingFlowProps {
  profile: BarbershopProfile;
}

const STEPS = [
  { id: 1, shortLabel: 'Serviço', title: 'Escolha o Serviço', subtitle: 'Preços transparentes em Kwanzas (Kz)' },
  { id: 2, shortLabel: 'Barbeiro', title: 'Escolha o Barbeiro', subtitle: 'Profissionais prontos para o seu atendimento' },
  { id: 3, shortLabel: 'Data', title: 'Escolha a Data', subtitle: 'Seleccione o dia mais conveniente' },
  { id: 4, shortLabel: 'Hora', title: 'Escolha a Hora', subtitle: 'Atendimento das 08:00 às 20:00 (intervalos de 30 min)' },
  { id: 5, shortLabel: 'Dados', title: 'Os Seus Dados & Pagamento', subtitle: 'Indique os seus dados e escolha como prefere pagar' },
  { id: 6, shortLabel: 'Confirmar', title: 'Confirmar Marcação', subtitle: 'Reveja todos os detalhes antes de finalizar' },
] as const;

interface LocalBookedSlot {
  barberId: string;
  date: string;
  time: string;
}

function getDemoStorageKey(slug: string): string {
  return `barberpro-ao:demo-slots:${slug}`;
}

function readLocalDemoSlots(slug: string): LocalBookedSlot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getDemoStorageKey(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalDemoSlot(slug: string, entry: LocalBookedSlot): void {
  if (typeof window === 'undefined') return;
  try {
    const current = readLocalDemoSlots(slug);
    const exists = current.some(
      (item) =>
        item.barberId === entry.barberId &&
        item.date === entry.date &&
        item.time === entry.time
    );
    if (!exists) {
      window.localStorage.setItem(
        getDemoStorageKey(slug),
        JSON.stringify([...current, entry])
      );
    }
  } catch {
    // Ignorar erros de storage privado
  }
}

export function BookingFlow({ profile }: BookingFlowProps) {
  const { barbershop, services, barbers, mode } = profile;

  const [step, setStep] = useState<number>(1);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedBarberId, setSelectedBarberId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [paymentChoice, setPaymentChoice] = useState<'local' | 'multicaixa_express'>('local');
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);

  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState<AppointmentRecord | null>(null);

  const selectableDays = useMemo(() => getNextDays(14), []);
  const allTimeSlots = useMemo(
    () =>
      generateTimeSlots(
        barbershop.openingHour,
        barbershop.closingHour,
        barbershop.slotIntervalMinutes
      ),
    [barbershop.openingHour, barbershop.closingHour, barbershop.slotIntervalMinutes]
  );

  const groupedSlots = useMemo(() => {
    return {
      manha: allTimeSlots.filter((slot) => Number(slot.split(':')[0]) < 12),
      tarde: allTimeSlots.filter((slot) => {
        const h = Number(slot.split(':')[0]);
        return h >= 12 && h < 18;
      }),
      noite: allTimeSlots.filter((slot) => Number(slot.split(':')[0]) >= 18),
    };
  }, [allTimeSlots]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  const selectedBarber = useMemo(
    () => barbers.find((b) => b.id === selectedBarberId) ?? null,
    [barbers, selectedBarberId]
  );

  const fetchAvailability = useCallback(
    async (barberId: string, date: string) => {
      if (!barberId || !date) return;
      setLoadingSlots(true);
      setErrorMessage(null);

      try {
        const params = new URLSearchParams({
          slug: barbershop.slug,
          barberId,
          date,
        });
        const response = await fetch(`/api/appointments?${params.toString()}`, {
          cache: 'no-store',
        });

        let apiSlots: string[] = [];
        if (response.ok) {
          const data = (await response.json()) as AvailabilityResponse;
          apiSlots = data.bookedSlots ?? [];
        }

        const merged = new Set<string>(apiSlots);
        if (mode === 'demo') {
          const localSlots = readLocalDemoSlots(barbershop.slug)
            .filter((item) => item.barberId === barberId && item.date === date)
            .map((item) => item.time);
          localSlots.forEach((slot) => merged.add(slot));
        }

        const finalBooked = Array.from(merged);
        setBookedSlots(finalBooked);

        setSelectedTime((prev) => (prev && finalBooked.includes(prev) ? '' : prev));
      } catch {
        setErrorMessage('Não foi possível actualizar os horários. Tente novamente.');
      } finally {
        setLoadingSlots(false);
      }
    },
    [barbershop.slug, mode]
  );

  useEffect(() => {
    if (selectedBarberId && selectedDate) {
      fetchAvailability(selectedBarberId, selectedDate);
    }
  }, [selectedBarberId, selectedDate, fetchAvailability]);

  const isStepValid = useCallback(
    (targetStep: number): boolean => {
      switch (targetStep) {
        case 1:
          return Boolean(selectedServiceId);
        case 2:
          return Boolean(selectedBarberId);
        case 3:
          return Boolean(selectedDate);
        case 4:
          return (
            Boolean(selectedTime) &&
            !bookedSlots.includes(selectedTime) &&
            !isSlotInPastForLuanda(selectedDate, selectedTime)
          );
        case 5:
          return customerName.trim().length >= 2 && isValidAngolaPhone(customerPhone);
        case 6:
          return true;
        default:
          return false;
      }
    },
    [
      selectedServiceId,
      selectedBarberId,
      selectedDate,
      selectedTime,
      bookedSlots,
      customerName,
      customerPhone,
    ]
  );

  function canNavigateToStep(targetStep: number): boolean {
    if (targetStep <= step) return true;
    for (let s = 1; s < targetStep; s++) {
      if (!isStepValid(s)) return false;
    }
    return true;
  }

  function handleNextStep() {
    setErrorMessage(null);

    if (step === 5) {
      if (customerName.trim().length < 2) {
        setErrorMessage('Por favor, indique o seu nome completo (mínimo 2 caracteres).');
        return;
      }
      if (!isValidAngolaPhone(customerPhone)) {
        setErrorMessage('Indique um telemóvel angolano válido (ex: 923 456 789 ou +244 923 456 789).');
        return;
      }
    }

    if (!isStepValid(step)) {
      return;
    }

    if (step < 6) {
      setStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handlePreviousStep() {
    setErrorMessage(null);
    if (step > 1) {
      setStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function handleConfirmBooking() {
    if (!selectedService || !selectedBarber || !selectedDate || !selectedTime) return;

    setSubmitting(true);
    setErrorMessage(null);
    setPaymentNotice(null);

    // Protecção local adicional em modo demonstração (útil em ambientes serverless)
    if (mode === 'demo') {
      const localConflict = readLocalDemoSlots(barbershop.slug).some(
        (item) =>
          item.barberId === selectedBarber.id &&
          item.date === selectedDate &&
          item.time === selectedTime
      );
      if (localConflict) {
        setSubmitting(false);
        setErrorMessage(
          `O horário ${selectedTime} já está reservado para ${selectedBarber.name}. Escolha outro horário ou outro barbeiro.`
        );
        setSelectedTime('');
        setStep(4);
        fetchAvailability(selectedBarber.id, selectedDate);
        return;
      }
    }

    try {
      let paymentReference: string | undefined;
      let paymentApprovedOnline = false;

      if (paymentChoice === 'multicaixa_express') {
        const payResponse = await fetch('/api/pagamento/multicaixa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amountKz: selectedService.priceKz,
            customerPhone: customerPhone.trim(),
            customerName: customerName.trim(),
            barbershopSlug: barbershop.slug,
            serviceName: selectedService.name,
          }),
        });

        const payPayload = await payResponse.json();
        if (!payResponse.ok || !payPayload.approved) {
          setErrorMessage(
            payPayload.error ||
              'Não foi possível aprovar o pagamento Multicaixa Express. Tente novamente.'
          );
          return;
        }

        paymentApprovedOnline = true;
        paymentReference = payPayload.transactionId;
        setPaymentNotice(payPayload.message || 'Pagamento simulado aprovado');
      }

      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barbershopSlug: barbershop.slug,
          serviceId: selectedService.id,
          barberId: selectedBarber.id,
          date: selectedDate,
          time: selectedTime,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          notes: notes.trim() || undefined,
          paymentChoice,
          paymentReference,
          paymentApprovedOnline,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          setSelectedTime('');
          setStep(4);
          await fetchAvailability(selectedBarber.id, selectedDate);
        }
        setErrorMessage(
          payload.error || 'Não foi possível concluir a marcação. Por favor, tente novamente.'
        );
        return;
      }

      const appointment = payload.appointment as AppointmentRecord;
      if (appointment.mode === 'demo') {
        saveLocalDemoSlot(barbershop.slug, {
          barberId: appointment.barberId,
          date: appointment.date,
          time: appointment.time,
        });
      }

      setBookedSlots((prev) => (prev.includes(appointment.time) ? prev : [...prev, appointment.time]));
      setConfirmedAppointment(appointment);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErrorMessage('Falha de ligação ao servidor. Verifique a internet e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetForNewBooking() {
    setConfirmedAppointment(null);
    setStep(1);
    setSelectedServiceId('');
    setSelectedTime('');
    setNotes('');
    setPaymentChoice('local');
    setPaymentNotice(null);
    setErrorMessage(null);
    if (selectedBarberId && selectedDate) {
      fetchAvailability(selectedBarberId, selectedDate);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Ecrã de confirmação final
  if (confirmedAppointment) {
    const formattedDateForWa = formatDatePtAo(confirmedAppointment.date);
    const whatsappText = encodeURIComponent(
      `Olá, acabei de marcar ${confirmedAppointment.serviceName} para ${formattedDateForWa} às ${confirmedAppointment.time} com ${confirmedAppointment.barberName}. Nome: ${confirmedAppointment.customerName}`
    );
    const cleanShopPhone = (barbershop.whatsapp || barbershop.phone).replace(/\D/g, '');
    const whatsappHref = `https://wa.me/${cleanShopPhone || '244923456789'}?text=${whatsappText}`;
    const paidOnline = confirmedAppointment.paymentStatus === 'pago';

    return (
      <section className="rounded-3xl border border-gold-500/40 bg-obsidian-900 p-6 shadow-gold sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-gold-500/50 bg-gold-500/15 text-gold-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <span className="rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">
            {paidOnline ? 'Marcação Confirmada · Pago Online' : 'Marcação Registada'}
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
            Até breve, {confirmedAppointment.customerName.split(' ')[0]}!
          </h2>
          <p className="mt-2 max-w-md text-sm text-white/65">
            O seu horário foi reservado em exclusivo com{' '}
            <span className="font-semibold text-white">{confirmedAppointment.barberName}</span>.
          </p>

          {paidOnline && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {paymentNotice || 'Pagamento simulado aprovado'} (Multicaixa Express)
              </span>
            </div>
          )}

          <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-obsidian-950 px-4 py-2 text-xs text-white/60">
            <span>Código da Marcação:</span>
            <strong className="font-mono text-sm tracking-wider text-gold-400">
              {confirmedAppointment.referenceCode}
            </strong>
          </div>
        </div>

        <div className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-obsidian-950/90 p-5 text-sm">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-white/55">Serviço</span>
            <span className="font-semibold text-white">{confirmedAppointment.serviceName}</span>
          </div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-white/55">Barbeiro</span>
            <span className="font-semibold text-white">{confirmedAppointment.barberName}</span>
          </div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-white/55">Data</span>
            <span className="text-right font-semibold text-white">
              {formattedDateForWa}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-white/55">Hora</span>
            <span className="font-semibold text-gold-300">{confirmedAppointment.time}</span>
          </div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-white/55">Telemóvel</span>
            <span className="font-semibold text-white">{confirmedAppointment.customerPhone}</span>
          </div>
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-white/55">Estado do Pagamento</span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                paidOnline
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-gold-500/35 bg-gold-500/10 text-gold-300'
              }`}
            >
              {paidOnline ? 'Pago Online (Multicaixa Express)' : 'Pagar no Local'}
            </span>
          </div>
          {confirmedAppointment.paymentReference && (
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-white/55">Ref. Pagamento</span>
              <span className="font-mono text-xs font-semibold text-emerald-300">
                {confirmedAppointment.paymentReference}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between pt-1">
            <span className="text-white/55">
              {paidOnline ? 'Valor Pago' : 'Valor a pagar na barbearia'}
            </span>
            <span className="text-lg font-bold text-gold-400">
              {formatKz(confirmedAppointment.priceKz)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-emerald-950/60 transition hover:bg-emerald-500 active:scale-[0.99]"
          >
            <MessageCircle className="h-5 w-5" />
            <span>Confirmar no WhatsApp da Barbearia</span>
          </a>

          <button
            type="button"
            onClick={handleResetForNewBooking}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-white transition hover:border-gold-500/40 hover:text-gold-300"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Fazer Nova Marcação</span>
          </button>
        </div>
      </section>
    );
  }

  const activeStepMeta = STEPS[step - 1];
  const dynamicSubtitle =
    step === 4
      ? `Atendimento das ${String(barbershop.openingHour).padStart(2, '0')}:00 às ${String(
          barbershop.closingHour
        ).padStart(2, '0')}:00 (intervalos de ${barbershop.slotIntervalMinutes} min)`
      : activeStepMeta.subtitle;

  return (
    <div className="space-y-6 pb-24 sm:pb-6">
      {/* Barra de Progresso dos 6 Passos */}
      <nav aria-label="Progresso da marcação" className="rounded-2xl border border-white/10 bg-obsidian-900/90 p-3 sm:p-4">
        <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
          {STEPS.map((item) => {
            const isActive = item.id === step;
            const isCompleted = item.id < step;
            const clickable = canNavigateToStep(item.id);

            return (
              <button
                key={item.id}
                type="button"
                disabled={!clickable}
                onClick={() => {
                  if (clickable) {
                    setErrorMessage(null);
                    setStep(item.id);
                  }
                }}
                className={`group flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-center transition ${
                  isActive
                    ? 'border border-gold-500/60 bg-gold-500/15 text-gold-300'
                    : isCompleted
                    ? 'border border-gold-500/25 bg-white/[0.03] text-white hover:border-gold-500/50'
                    : 'border border-transparent text-white/35'
                } ${clickable ? 'cursor-pointer' : 'cursor-not-allowed'}`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    isActive
                      ? 'bg-gold-500 text-obsidian-950'
                      : isCompleted
                      ? 'bg-gold-500/25 text-gold-300'
                      : 'bg-white/10 text-white/40'
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : item.id}
                </span>
                <span className="truncate text-[10px] font-medium sm:text-xs">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Resumo compacto das escolhas actuais */}
      {(selectedService || selectedBarber || selectedDate || selectedTime) && step < 6 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gold-500/20 bg-obsidian-900/70 px-4 py-3 text-xs text-white/80">
          {selectedService && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-gold-200">
              <Scissors className="h-3 w-3 text-gold-400" />
              {selectedService.name} · <strong>{formatKz(selectedService.priceKz)}</strong>
            </span>
          )}
          {selectedBarber && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
              <UserCheck className="h-3 w-3 text-gold-400" />
              {selectedBarber.name}
            </span>
          )}
          {selectedDate && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
              <CalendarDays className="h-3 w-3 text-gold-400" />
              {selectedDate}
            </span>
          )}
          {selectedTime && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
              <Clock className="h-3 w-3 text-gold-400" />
              {selectedTime}
            </span>
          )}
        </div>
      )}

      {/* Alerta de erro */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <p>{errorMessage}</p>
        </div>
      )}

      {/* Cartão principal do passo actual */}
      <section className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 shadow-card sm:p-7">
        <div className="mb-6 flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              Passo {step} de 6
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              {activeStepMeta.title}
            </h2>
            <p className="mt-1 text-sm text-white/60">{dynamicSubtitle}</p>
          </div>
        </div>

        {/* PASSO 1: SERVIÇO */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {services.map((service) => {
              const selected = selectedServiceId === service.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => {
                    setSelectedServiceId(service.id);
                    setErrorMessage(null);
                  }}
                  className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition active:scale-[0.99] ${
                    selected
                      ? 'border-gold-500 bg-gold-500/10 shadow-gold'
                      : 'border-white/10 bg-obsidian-950/70 hover:border-gold-500/45'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                            selected
                              ? 'border-gold-400 bg-gold-500 text-obsidian-950'
                              : 'border-white/10 bg-white/[0.04] text-gold-400'
                          }`}
                        >
                          <Scissors className="h-4 w-4" />
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-white">{service.name}</h3>
                          <span className="text-xs text-white/50">{service.durationMinutes} min</span>
                        </div>
                      </div>

                      {service.tag && (
                        <span className="rounded-full border border-gold-500/35 bg-gold-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-gold-300">
                          {service.tag}
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-white/60">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="text-lg font-bold text-gold-400">
                      {formatKz(service.priceKz)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        selected ? 'text-gold-300' : 'text-white/45'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="h-4 w-4" />
                          Seleccionado
                        </>
                      ) : (
                        'Escolher'
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* PASSO 2: BARBEIRO */}
        {step === 2 && (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {barbers.map((barber) => {
              const selected = selectedBarberId === barber.id;
              return (
                <button
                  key={barber.id}
                  type="button"
                  onClick={() => {
                    if (selectedBarberId !== barber.id) {
                      setSelectedBarberId(barber.id);
                      setSelectedTime('');
                    }
                    setErrorMessage(null);
                  }}
                  className={`flex flex-col items-center rounded-2xl border p-5 text-center transition active:scale-[0.99] ${
                    selected
                      ? 'border-gold-500 bg-gold-500/10 shadow-gold'
                      : 'border-white/10 bg-obsidian-950/70 hover:border-gold-500/45'
                  }`}
                >
                  {barber.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={barber.photoUrl}
                      alt={barber.name}
                      className={`h-16 w-16 rounded-full border-2 object-cover ${
                        selected ? 'border-gold-400' : 'border-gold-500/40'
                      }`}
                    />
                  ) : (
                    <div
                      className={`flex h-16 w-16 items-center justify-center rounded-full border-2 font-display text-lg font-bold ${
                        selected
                          ? 'border-gold-400 bg-gold-500 text-obsidian-950'
                          : 'border-gold-500/40 bg-obsidian-800 text-gold-300'
                      }`}
                    >
                      {barber.avatarInitials}
                    </div>
                  )}
                  <h3 className="mt-4 text-base font-bold text-white">{barber.name}</h3>
                  <p className="mt-1 text-xs text-white/60">{barber.specialty}</p>
                  <span className="mt-3 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-white/70">
                    {barber.experienceYears} anos de experiência
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* PASSO 3: DATA */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-7">
              {selectableDays.map((day) => {
                const isClosedDay = !barbershop.workingDays.includes(day.weekday);
                const selected = selectedDate === day.iso;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    disabled={isClosedDay}
                    onClick={() => {
                      if (selectedDate !== day.iso) {
                        setSelectedDate(day.iso);
                        setSelectedTime('');
                      }
                      setErrorMessage(null);
                    }}
                    className={`flex flex-col items-center rounded-2xl border px-2 py-3.5 transition active:scale-[0.98] ${
                      isClosedDay
                        ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-white/25'
                        : selected
                        ? 'border-gold-500 bg-gold-500/15 text-white shadow-gold'
                        : 'border-white/10 bg-obsidian-950/70 text-white/80 hover:border-gold-500/45'
                    }`}
                  >
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wider ${
                        isClosedDay ? 'text-white/30' : 'text-gold-400'
                      }`}
                    >
                      {day.isToday ? 'Hoje' : day.isTomorrow ? 'Amanhã' : day.weekdayShort}
                    </span>
                    <span className="mt-1 text-xl font-bold">{day.dayNumber}</span>
                    <span className="text-xs opacity-60">
                      {isClosedDay ? 'Fechado' : day.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedDate && (
              <div className="flex items-center gap-2 rounded-xl border border-gold-500/25 bg-gold-500/5 px-4 py-3 text-xs text-gold-200">
                <CalendarDays className="h-4 w-4 shrink-0 text-gold-400" />
                <span>
                  Data escolhida: <strong className="text-white">{formatDatePtAo(selectedDate)}</strong>
                </span>
              </div>
            )}
          </div>
        )}

        {/* PASSO 4: HORA */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-obsidian-950/80 px-4 py-3 text-xs text-white/70">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gold-400" />
                <span>
                  Agenda de <strong className="text-white">{selectedBarber?.name}</strong> em{' '}
                  <strong className="text-white">{formatDatePtAo(selectedDate)}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => fetchAvailability(selectedBarberId, selectedDate)}
                disabled={loadingSlots}
                className="inline-flex items-center gap-1.5 text-gold-400 hover:text-gold-300 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingSlots ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-white/60">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-white/30 bg-obsidian-950" />
                Disponível
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gold-500" />
                Seleccionado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                Ocupado / Indisponível
              </span>
            </div>

            {loadingSlots ? (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {Array.from({ length: 12 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-12 animate-pulse rounded-xl border border-white/5 bg-white/[0.04]"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                {[
                  { label: 'Manhã', slots: groupedSlots.manha },
                  { label: 'Tarde', slots: groupedSlots.tarde },
                  { label: 'Fim de Tarde / Noite', slots: groupedSlots.noite },
                ]
                  .filter((group) => group.slots.length > 0)
                  .map((group) => (
                  <div key={group.label}>
                    <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-white/50">
                      {group.label}
                    </h3>
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                      {group.slots.map((slot) => {
                        const isBooked = bookedSlots.includes(slot);
                        const isPast = isSlotInPastForLuanda(selectedDate, slot);
                        const disabled = isBooked || isPast;
                        const isSelected = selectedTime === slot;

                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              setSelectedTime(slot);
                              setErrorMessage(null);
                            }}
                            className={`flex flex-col items-center justify-center rounded-xl border px-2 py-3 text-sm font-semibold transition ${
                              disabled
                                ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-white/25'
                                : isSelected
                                ? 'border-gold-400 bg-gold-500 text-obsidian-950 shadow-gold'
                                : 'border-white/10 bg-obsidian-950/80 text-white hover:border-gold-500/60 hover:text-gold-300'
                            }`}
                          >
                            <span className={disabled ? 'line-through' : ''}>{slot}</span>
                            {isBooked && (
                              <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-medium text-red-400/80">
                                <Lock className="h-2.5 w-2.5" />
                                Ocupado
                              </span>
                            )}
                            {!isBooked && isPast && (
                              <span className="mt-0.5 text-[10px] text-white/30">Passou</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PASSO 5: NOME + TELEFONE */}
        {step === 5 && (
          <div className="space-y-5">
            <div>
              <label
                htmlFor="customerName"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-white/70"
              >
                Nome Completo *
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-4 py-3.5 focus-within:border-gold-500">
                <User className="h-4 w-4 text-gold-400" />
                <input
                  id="customerName"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="Ex: João Manuel da Silva"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="customerPhone"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-white/70"
              >
                Telemóvel (Angola) *
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-4 py-3.5 focus-within:border-gold-500">
                <Phone className="h-4 w-4 text-gold-400" />
                <span className="border-r border-white/15 pr-3 text-sm font-semibold text-gold-300">
                  +244
                </span>
                <input
                  id="customerPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="923 456 789"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                />
              </div>
              <p className="mt-1.5 text-xs text-white/45">
                Aceita números Unitel, Africell ou Movicel (9 dígitos, começando por 9).
              </p>
            </div>

            {/* Forma de Pagamento (Pagar no Local vs Pagar Agora com Multicaixa Express) */}
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-white/70">
                Como prefere pagar?
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPaymentChoice('local')}
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                    paymentChoice === 'local'
                      ? 'border-gold-500 bg-gold-500/10 shadow-gold'
                      : 'border-white/10 bg-obsidian-950/80 hover:border-gold-500/40'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      paymentChoice === 'local'
                        ? 'border-gold-400 bg-gold-500 text-obsidian-950'
                        : 'border-white/10 bg-white/[0.04] text-gold-400'
                    }`}
                  >
                    <Store className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">Pagar no Local</p>
                    <p className="mt-0.5 text-xs text-white/55">
                      Padrão · pague na barbearia em Dinheiro, TPA ou Express.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentChoice('multicaixa_express')}
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                    paymentChoice === 'multicaixa_express'
                      ? 'border-gold-500 bg-gold-500/10 shadow-gold'
                      : 'border-white/10 bg-obsidian-950/80 hover:border-gold-500/40'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      paymentChoice === 'multicaixa_express'
                        ? 'border-gold-400 bg-gold-500 text-obsidian-950'
                        : 'border-white/10 bg-white/[0.04] text-gold-400'
                    }`}
                  >
                    <Smartphone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">
                      Pagar Agora com Multicaixa Express
                    </p>
                    <p className="mt-0.5 text-xs text-white/55">
                      Marcação fica logo <strong>Confirmada</strong>.
                    </p>
                  </div>
                </button>
              </div>

              {paymentChoice === 'multicaixa_express' && (
                <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-gold-500/35 bg-gold-500/10 p-3.5 text-xs text-gold-100">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                  <div>
                    <p className="font-semibold text-gold-200">
                      Vais receber um pedido de pagamento no teu Multicaixa Express. Insere o PIN
                      para confirmar.
                    </p>
                    <p className="mt-1 text-[11px] text-gold-200/75">
                      Modo de teste activo: ao confirmar, o pagamento é simulado e aprovado
                      imediatamente.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="notes"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-white/70"
              >
                Observações (opcional)
              </label>
              <textarea
                id="notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Degradê baixo, risco lateral, preferência de acabamento..."
                className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-gold-500"
              />
            </div>
          </div>
        )}

        {/* PASSO 6: CONFIRMAR MARCAÇÃO */}
        {step === 6 && selectedService && selectedBarber && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-gold-500/35 bg-obsidian-950 p-5">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3 text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
                <Sparkles className="h-4 w-4" />
                <span>Resumo da Sua Marcação</span>
              </div>

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Barbearia</dt>
                  <dd className="text-right font-semibold text-white">{barbershop.name}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Serviço</dt>
                  <dd className="text-right font-semibold text-white">{selectedService.name}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Barbeiro</dt>
                  <dd className="text-right font-semibold text-white">{selectedBarber.name}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Data</dt>
                  <dd className="text-right font-semibold text-white">
                    {formatDatePtAo(selectedDate)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Hora</dt>
                  <dd className="text-right font-bold text-gold-300">{selectedTime}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-3">
                  <dt className="text-white/55">Cliente</dt>
                  <dd className="text-right font-semibold text-white">{customerName.trim()}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Telemóvel</dt>
                  <dd className="text-right font-semibold text-white">
                    {normalizeAngolaPhone(customerPhone)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-white/55">Pagamento</dt>
                  <dd className="text-right font-semibold text-gold-300">
                    {paymentChoice === 'multicaixa_express'
                      ? 'Pagar Agora · Multicaixa Express'
                      : 'Pagar no Local'}
                  </dd>
                </div>
                {notes.trim() && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-white/55">Observações</dt>
                    <dd className="max-w-xs text-right text-white/80">{notes.trim()}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 border-t border-gold-500/25 pt-4">
                  <dt className="text-base font-semibold text-white">Total Estimado</dt>
                  <dd className="text-2xl font-bold text-gold-400">
                    {formatKz(selectedService.priceKz)}
                  </dd>
                </div>
              </dl>
            </div>

            {paymentChoice === 'multicaixa_express' ? (
              <div className="rounded-2xl border border-gold-500/35 bg-gold-500/10 p-4 text-center text-xs text-gold-100">
                <p className="font-semibold">
                  Vais receber um pedido de pagamento no teu Multicaixa Express. Insere o PIN para
                  confirmar.
                </p>
                <p className="mt-1 text-[11px] text-gold-200/75">
                  Após aprovação, a sua marcação fica imediatamente <strong>Confirmada</strong>.
                </p>
              </div>
            ) : (
              <p className="text-center text-xs text-white/50">
                Ao confirmar, este horário fica reservado em exclusivo para si com{' '}
                {selectedBarber.name}. Pagamento efectuado presencialmente na barbearia.
              </p>
            )}
          </div>
        )}

        {/* Controlos de navegação desktop */}
        <div className="mt-7 hidden items-center justify-between border-t border-white/10 pt-5 sm:flex">
          <button
            type="button"
            onClick={handlePreviousStep}
            disabled={step === 1 || submitting}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-white transition hover:border-gold-500/40 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Voltar</span>
          </button>

          {step < 6 ? (
            <button
              type="button"
              onClick={handleNextStep}
              disabled={step !== 5 && !isStepValid(step)}
              className="gold-button inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-bold text-obsidian-950 transition disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Continuar</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirmBooking}
              disabled={submitting}
              className="gold-button inline-flex items-center gap-2 rounded-xl px-8 py-3.5 text-sm font-bold text-obsidian-950 shadow-gold transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>
                    {paymentChoice === 'multicaixa_express'
                      ? 'A processar Multicaixa Express...'
                      : 'A confirmar marcação...'}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {paymentChoice === 'multicaixa_express'
                      ? 'Pagar e Confirmar Marcação'
                      : 'Confirmar Marcação'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </section>

      {/* Barra fixa de acção para telemóvel */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold-500/25 bg-obsidian-950/95 px-4 py-3 backdrop-blur-md sm:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={handlePreviousStep}
              disabled={submitting}
              aria-label="Passo anterior"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-obsidian-900 text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          {step < 6 ? (
            <button
              type="button"
              onClick={handleNextStep}
              disabled={step !== 5 && !isStepValid(step)}
              className="gold-button flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-obsidian-950 transition disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>
                {selectedService && step === 1
                  ? `Continuar · ${formatKz(selectedService.priceKz)}`
                  : 'Continuar'}
              </span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirmBooking}
              disabled={submitting}
              className="gold-button flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-obsidian-950 shadow-gold transition disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>
                    {paymentChoice === 'multicaixa_express' ? 'A pagar...' : 'A confirmar...'}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {paymentChoice === 'multicaixa_express'
                      ? 'Pagar e Confirmar'
                      : 'Confirmar Marcação'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
