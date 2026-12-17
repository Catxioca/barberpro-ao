'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Banknote,
  Crown,
  Edit3,
  Phone,
  Plus,
  Power,
  Scissors,
  TrendingUp,
  UserPlus,
  X,
} from 'lucide-react';
import { formatKz } from '@/lib/format';
import { getPlanByCode, type PlanCode } from '@/lib/plans';
import type { BarberWithRevenue } from '@/types/management';

interface BarbersManagerClientProps {
  initialBarbers: BarberWithRevenue[];
  currentPlanCode: PlanCode;
}

interface BarberFormState {
  name: string;
  phone: string;
  specialty: string;
  photoUrl: string;
  experienceYears: string;
}

const EMPTY_FORM: BarberFormState = {
  name: '',
  phone: '+244 923 ',
  specialty: 'Corte Clássico & Degradê',
  photoUrl: '',
  experienceYears: '4',
};

export function BarbersManagerClient({
  initialBarbers,
  currentPlanCode,
}: BarbersManagerClientProps) {
  const [barbers, setBarbers] = useState<BarberWithRevenue[]>(initialBarbers);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBarber, setEditingBarber] = useState<BarberWithRevenue | null>(null);
  const [form, setForm] = useState<BarberFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [upgradeWarning, setUpgradeWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const plan = getPlanByCode(currentPlanCode);
  const activeBarbersCount = barbers.filter((b) => b.active).length;
  const reachedPlanLimit =
    plan.maxBarbers !== null && activeBarbersCount >= plan.maxBarbers;

  async function refreshBarbers() {
    const res = await fetch('/api/admin/barbers', { cache: 'no-store' });
    if (res.ok) {
      const payload = await res.json();
      setBarbers(payload.barbers ?? []);
    }
  }

  function openAddModal() {
    if (reachedPlanLimit) {
      setUpgradeWarning(
        plan.code === 'basico'
          ? 'Faz upgrade para o Plano PRO para adicionar mais barbeiros'
          : 'Faz upgrade para o Plano Premium para adicionar barbeiros ilimitados'
      );
      return;
    }
    setUpgradeWarning(null);
    setEditingBarber(null);
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(barber: BarberWithRevenue) {
    setEditingBarber(barber);
    setForm({
      name: barber.name,
      phone: barber.phone,
      specialty: barber.specialty,
      photoUrl: barber.photoUrl ?? '',
      experienceYears: String(barber.experienceYears || 3),
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const url = editingBarber
        ? `/api/admin/barbers/${editingBarber.id}`
        : '/api/admin/barbers';
      const method = editingBarber ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          specialty: form.specialty,
          photoUrl: form.photoUrl.trim() || null,
          experienceYears: Number(form.experienceYears) || 3,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || 'Erro ao gravar dados do barbeiro.');
        return;
      }

      await refreshBarbers();
      setModalOpen(false);
      setFeedback(
        editingBarber
          ? `Barbeiro ${form.name} actualizado com sucesso.`
          : `Barbeiro ${form.name} adicionado à equipa.`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(barber: BarberWithRevenue) {
    setTogglingId(barber.id);
    setFeedback(null);
    try {
      const nextActive = !barber.active;
      const response = await fetch(`/api/admin/barbers/${barber.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: nextActive }),
      });

      if (response.ok) {
        await refreshBarbers();
        setFeedback(
          nextActive
            ? `${barber.name} reactivado e visível na página pública.`
            : `${barber.name} desactivado (ocultado da página pública).`
        );
      }
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
              Equipa & Desempenho
            </p>
            <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/35 bg-gold-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-gold-300">
              <Crown className="h-3 w-3" />
              {plan.name} ({activeBarbersCount}/
              {plan.maxBarbers === null ? 'Ilimitado' : plan.maxBarbers} barbeiros)
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Gestão de Barbeiros
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Adicione profissionais, edite perfis e acompanhe a faturação diária e mensal em Kz.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-obsidian-950 shadow-gold transition sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Adicionar Barbeiro</span>
        </button>
      </div>

      {upgradeWarning && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/50 bg-amber-500/10 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-bold text-amber-200">{upgradeWarning}</p>
              <p className="mt-0.5 text-xs text-amber-100/75">
                O {plan.name} permite até {plan.maxBarbers} barbeiros activos. Actualize para
                desbloquear até 10 barbeiros ou barbeiros ilimitados.
              </p>
            </div>
          </div>

          <Link
            href="/planos"
            className="gold-button inline-flex shrink-0 items-center justify-center rounded-xl px-4 py-2.5 text-xs font-bold text-obsidian-950"
          >
            Ver Planos & Upgrade
          </Link>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-gold-500/40 bg-gold-500/10 px-4 py-3 text-xs font-medium text-gold-100"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-gold-300 hover:text-white"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Lista de Barbeiros */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {barbers.map((barber) => (
          <article
            key={barber.id}
            className={`flex flex-col justify-between rounded-3xl border p-5 transition ${
              barber.active
                ? 'border-white/10 bg-obsidian-900 hover:border-gold-500/35'
                : 'border-white/5 bg-obsidian-900/50 opacity-70'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  {barber.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={barber.photoUrl}
                      alt={barber.name}
                      className="h-14 w-14 rounded-2xl border border-gold-500/40 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-gold-500/40 bg-obsidian-800 font-display text-lg font-bold text-gold-300">
                      {barber.avatarInitials}
                    </div>
                  )}

                  <div>
                    <h2 className="text-base font-bold text-white">{barber.name}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/60">
                      <Phone className="h-3 w-3 text-gold-400" />
                      {barber.phone}
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    barber.active
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                      : 'border-red-500/35 bg-red-500/10 text-red-300'
                  }`}
                >
                  {barber.active ? 'Activo' : 'Desactivado'}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-obsidian-950/70 px-3 py-2 text-xs text-white/75">
                <Scissors className="h-3.5 w-3.5 shrink-0 text-gold-400" />
                <span>{barber.specialty}</span>
              </div>

              {/* Faturação Hoje e Este Mês */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-gold-500/25 bg-gold-500/[0.06] p-3">
                  <div className="flex items-center gap-1 text-[11px] text-white/60">
                    <Banknote className="h-3 w-3 text-gold-400" />
                    <span>Faturou Hoje</span>
                  </div>
                  <p className="mt-1.5 text-base font-bold text-gold-400">
                    {formatKz(barber.revenueTodayKz)}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-obsidian-950/80 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-white/60">
                    <TrendingUp className="h-3 w-3 text-gold-400" />
                    <span>Este Mês</span>
                  </div>
                  <p className="mt-1.5 text-base font-bold text-white">
                    {formatKz(barber.revenueMonthKz)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => openEditModal(barber)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-white transition hover:border-gold-500/45 hover:text-gold-300"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Editar</span>
              </button>

              <button
                type="button"
                disabled={togglingId === barber.id}
                onClick={() => handleToggleActive(barber)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                  barber.active
                    ? 'border-red-500/35 bg-red-500/10 text-red-200 hover:bg-red-500/20'
                    : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                <span>{barber.active ? 'Desactivar' : 'Reactivar'}</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Modal Adicionar / Editar Barbeiro */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-gold-500/35 bg-obsidian-900 p-6 shadow-gold">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-gold-400" />
                <h2 className="font-display text-xl font-bold text-white">
                  {editingBarber ? 'Editar Barbeiro' : 'Adicionar Barbeiro'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar"
                className="rounded-lg p-1 text-white/50 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">Nome *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Ex: Mestre Carlos"
                  className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">Telefone *</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+244 923 456 789"
                  className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">
                  Especialidade *
                </label>
                <input
                  type="text"
                  required
                  value={form.specialty}
                  onChange={(e) => setForm((f) => ({ ...f, specialty: e.target.value }))}
                  placeholder="Ex: Degradê Navalhado & Barba"
                  className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-white/70">
                    URL da Foto (opcional)
                  </label>
                  <input
                    type="url"
                    value={form.photoUrl}
                    onChange={(e) => setForm((f) => ({ ...f, photoUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-white/70">Anos Exp.</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={form.experienceYears}
                    onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))}
                    className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/80 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="gold-button rounded-xl px-5 py-2.5 text-xs font-bold text-obsidian-950 disabled:opacity-50"
                >
                  {saving ? 'A guardar...' : editingBarber ? 'Guardar Alterações' : 'Adicionar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
