'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Banknote,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Crown,
  ExternalLink,
  Lock,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import { formatKz } from '@/lib/format';
import { getPlanByCode, SUBSCRIPTION_PLANS, type PlanCode } from '@/lib/plans';
import type {
  BarbershopStatus,
  PlatformBarbershop,
  SuperAdminDashboardData,
  SuperAdminSession,
} from '@/types/platform';

interface SuperAdminDashboardClientProps {
  session: SuperAdminSession;
  initialData: SuperAdminDashboardData;
}

export function SuperAdminDashboardClient({
  session,
  initialData,
}: SuperAdminDashboardClientProps) {
  const router = useRouter();
  const [data, setData] = useState<SuperAdminDashboardData>(initialData);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/superadmin/dashboard', { cache: 'no-store' });
      if (response.ok) {
        const next = (await response.json()) as SuperAdminDashboardData;
        setData(next);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleToggleBlock(shop: PlatformBarbershop) {
    const nextStatus: BarbershopStatus = shop.status === 'ativa' ? 'bloqueada' : 'ativa';
    setUpdatingId(shop.id);
    setToast(null);
    try {
      const response = await fetch(`/api/superadmin/barbershops/${shop.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (response.ok) {
        await refreshData();
        setToast(
          nextStatus === 'bloqueada'
            ? `${shop.name} foi bloqueada. Dashboard suspenso e /barbearia/${shop.slug} mostra "Barbearia temporariamente indisponível".`
            : `${shop.name} foi desbloqueada e está novamente operacional.`
        );
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handlePlanChange(shop: PlatformBarbershop, planCode: PlanCode) {
    setUpdatingId(shop.id);
    setToast(null);
    try {
      const response = await fetch(`/api/superadmin/barbershops/${shop.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planCode }),
      });
      if (response.ok) {
        await refreshData();
        const plan = getPlanByCode(planCode);
        setToast(`Plano de ${shop.name} alterado para ${plan.name} (${formatKz(plan.priceKz)}/mês).`);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleLogout() {
    await fetch('/api/superadmin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  return (
    <div className="barber-grid-bg min-h-screen pb-12">
      {/* Cabeçalho Super Admin */}
      <header className="sticky top-0 z-30 border-b border-gold-500/25 bg-obsidian-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-500/50 bg-gold-500/15 text-gold-400">
              <Crown className="h-4 w-4" />
            </span>
            <div>
              <span className="font-display text-base font-bold text-white sm:text-lg">
                BARBERPRO <span className="text-gold-400">SUPER ADMIN</span>
              </span>
              <p className="text-[10px] text-white/50">{session.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/registar"
              className="hidden rounded-xl border border-gold-500/35 bg-gold-500/10 px-3 py-2 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20 sm:inline-flex"
            >
              + Nova Barbearia
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/80 transition hover:border-red-500/40 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              Controlo Global da Plataforma
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              Dashboard Super Admin
            </h1>
            <p className="mt-1 text-sm text-white/60">
              Gerencie todas as barbearias registadas, planos de assinatura e bloqueios por falta de
              pagamento.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gold-500/35 bg-gold-500/10 px-4 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar Dados</span>
          </button>
        </div>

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

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-obsidian-900 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/60">Total de Barbearias</span>
              <Building2 className="h-4 w-4 text-gold-400" />
            </div>
            <p className="mt-3 text-2xl font-bold text-white">
              {data.metrics.totalBarbershops}
            </p>
            <p className="mt-1 text-[11px] text-white/45">Contas registadas em Angola</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-obsidian-900 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/60">Marcações Hoje</span>
              <CalendarCheck2 className="h-4 w-4 text-gold-400" />
            </div>
            <p className="mt-3 text-2xl font-bold text-white">
              {data.metrics.appointmentsTodayAll}
            </p>
            <p className="mt-1 text-[11px] text-white/45">Em todas as barbearias</p>
          </div>

          <div className="rounded-2xl border border-gold-500/40 bg-obsidian-900 p-4 shadow-gold sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gold-300">Faturação da Plataforma</span>
              <Banknote className="h-4 w-4 text-gold-400" />
            </div>
            <p className="mt-3 text-xl font-bold text-gold-400 sm:text-2xl">
              {formatKz(data.metrics.platformRevenueTotalKz)}
            </p>
            <p className="mt-1 text-[11px] text-white/45">Assinaturas + volume global</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-obsidian-900 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/60">Activas / Bloqueadas</span>
              <ShieldAlert className="h-4 w-4 text-gold-400" />
            </div>
            <p className="mt-3 text-xl font-bold text-white sm:text-2xl">
              <span className="text-emerald-400">{data.metrics.activeBarbershops}</span>
              <span className="mx-1.5 text-white/30">/</span>
              <span className="text-red-400">{data.metrics.blockedBarbershops}</span>
            </p>
            <p className="mt-1 text-[11px] text-white/45">Activas vs Bloqueadas</p>
          </div>
        </section>

        {/* Lista de todas as barbearias */}
        <section className="rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-display text-xl font-bold text-white">
              Barbearias Registadas ({data.barbershops.length})
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {data.barbershops.map((shop) => {
              const plan = getPlanByCode(shop.planCode);
              const isBlocked = shop.status === 'bloqueada';
              const isBusy = updatingId === shop.id;
              const regDate = shop.createdAt.slice(0, 10);

              return (
                <article
                  key={shop.id}
                  className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition lg:flex-row lg:items-center ${
                    isBlocked
                      ? 'border-red-500/35 bg-red-950/15'
                      : 'border-white/10 bg-obsidian-950/85 hover:border-gold-500/35'
                  }`}
                >
                  <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{shop.name}</h3>
                        <Link
                          href={`/barbearia/${shop.slug}`}
                          target="_blank"
                          aria-label={`Abrir página pública de ${shop.name}`}
                          className="text-gold-400 hover:text-gold-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                      <p className="mt-0.5 text-xs text-white/55">Dono: {shop.ownerName}</p>
                    </div>

                    <div className="text-xs text-white/70">
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-gold-400" />
                        {shop.phone}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-white/55">
                        <MapPin className="h-3.5 w-3.5 text-gold-400" />
                        {shop.city} · Registo: {regDate}
                      </p>
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-wider text-white/40">
                        Plano Actual
                      </label>
                      <select
                        aria-label={`Alterar plano de ${shop.name}`}
                        value={shop.planCode}
                        disabled={isBusy}
                        onChange={(e) => handlePlanChange(shop, e.target.value as PlanCode)}
                        className="rounded-xl border border-gold-500/35 bg-obsidian-900 px-3 py-1.5 text-xs font-semibold text-gold-300 outline-none focus:border-gold-400"
                      >
                        {SUBSCRIPTION_PLANS.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.shortName} — {formatKz(p.priceKz)}/mês
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-[10px] text-white/45">
                        {plan.maxBarbers === null
                          ? 'Barbeiros ilimitados'
                          : `Até ${plan.maxBarbers} barbeiros`}
                      </p>
                    </div>

                    <div className="flex items-center lg:justify-end">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                          isBlocked
                            ? 'border-red-500/40 bg-red-500/15 text-red-300'
                            : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {isBlocked ? (
                          <>
                            <Lock className="h-3 w-3" />
                            <span>Bloqueada</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Activa</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t border-white/10 pt-3 lg:border-t-0 lg:pt-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleBlock(shop)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition disabled:opacity-50 lg:w-auto ${
                        isBlocked
                          ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                          : 'border-red-500/45 bg-red-500/15 text-red-200 hover:bg-red-500/25'
                      }`}
                    >
                      {isBlocked ? (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          <span>Desbloquear</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Bloquear</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
