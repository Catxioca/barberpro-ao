import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, Clock, MapPin, Phone, Scissors, ShieldAlert } from 'lucide-react';
import { BookingFlow } from '@/components/BookingFlow';
import { getBarbershopProfile } from '@/lib/booking-repository';
import {
  formatSlugToBarbershopName,
  formatWorkingDaysLabel,
  getBarbershopOpenStatus,
} from '@/lib/format';
import { getBarbershopPlatformInfo } from '@/lib/platform-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

interface PageProps {
  params: {
    nome: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const shopName = formatSlugToBarbershopName(params.nome);
  return {
    title: `${shopName} — Marcação Online | BARBERPRO AO`,
    description: `Reserve o seu corte ou barba em ${shopName}. Horário 08h às 20h, preços em Kwanzas (Kz) e confirmação imediata.`,
  };
}

export default async function BarbershopBookingPage({ params }: PageProps) {
  const [platformInfo, profile] = await Promise.all([
    getBarbershopPlatformInfo(params.nome),
    getBarbershopProfile(params.nome),
  ]);

  if (platformInfo.status === 'bloqueada') {
    return (
      <main className="barber-grid-bg flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-gold-500/30 bg-obsidian-900 p-8 text-center shadow-card">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-300">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-white">
            Barbearia temporariamente indisponível
          </h1>
          <p className="mt-2 text-sm text-white/60">
            {profile.barbershop.name} não está a aceitar marcações online neste momento. Tente
            novamente mais tarde.
          </p>
          <Link
            href="/"
            className="gold-button mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-obsidian-950"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar para BARBERPRO AO</span>
          </Link>
        </div>
      </main>
    );
  }

  const { barbershop, mode } = profile;
  const openStatus = getBarbershopOpenStatus(
    barbershop.openingHour,
    barbershop.closingHour,
    barbershop.workingDays
  );
  const workingDaysLabel = formatWorkingDaysLabel(barbershop.workingDays);

  return (
    <main className="barber-grid-bg min-h-screen">
      {/* Cabeçalho da Barbearia */}
      <header className="border-b border-gold-500/20 bg-obsidian-950/90 backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 transition hover:text-gold-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>BARBERPRO AO</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                  openStatus.isOpen
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/45 bg-amber-500/10 text-amber-200'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    openStatus.isOpen ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {openStatus.message}
              </span>

              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  mode === 'supabase'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-gold-500/35 bg-gold-500/10 text-gold-300'
                }`}
              >
                {mode === 'supabase' ? 'Agenda em Tempo Real' : 'Modo Demonstração'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-3.5">
            {barbershop.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={barbershop.logoUrl}
                alt={barbershop.name}
                className="h-14 w-14 shrink-0 rounded-2xl border border-gold-500/45 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-gold-500/45 bg-gold-500/15 text-gold-400">
                <Scissors className="h-6 w-6" />
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {barbershop.name}
              </h1>
              <p className="mt-1 text-sm text-white/65">{barbershop.tagline}</p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/55">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-gold-400" />
                  {barbershop.address}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-gold-400" />
                  {String(barbershop.openingHour).padStart(2, '0')}:00 –{' '}
                  {String(barbershop.closingHour).padStart(2, '0')}:00 ({barbershop.slotIntervalMinutes}{' '}
                  min)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-gold-400" />
                  {workingDaysLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-gold-400" />
                  {barbershop.whatsapp || barbershop.phone}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Fluxo Interactivo de Marcação */}
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <BookingFlow profile={profile} />
      </div>
    </main>
  );
}
