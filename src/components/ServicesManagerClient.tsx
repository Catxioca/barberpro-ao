'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Clock,
  Edit3,
  ExternalLink,
  Plus,
  Power,
  Scissors,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { formatKz } from '@/lib/format';
import type { BarberService } from '@/types/booking';

interface ServicesManagerClientProps {
  initialServices: BarberService[];
  barbershopSlug: string;
}

interface ServiceFormState {
  name: string;
  description: string;
  priceKz: string;
  durationMinutes: string;
}

const EMPTY_FORM: ServiceFormState = {
  name: '',
  description: '',
  priceKz: '3500',
  durationMinutes: '30',
};

const DURATION_OPTIONS = [15, 30, 45, 60, 90];

export function ServicesManagerClient({
  initialServices,
  barbershopSlug,
}: ServicesManagerClientProps) {
  const [services, setServices] = useState<BarberService[]>(initialServices);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<BarberService | null>(null);
  const [form, setForm] = useState<ServiceFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refreshServices() {
    const res = await fetch('/api/admin/services', { cache: 'no-store' });
    if (res.ok) {
      const payload = await res.json();
      setServices(payload.services ?? []);
    }
  }

  function openAddModal() {
    setEditingService(null);
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  }

  function openEditModal(service: BarberService) {
    setEditingService(service);
    setForm({
      name: service.name,
      description: service.description,
      priceKz: String(service.priceKz),
      durationMinutes: String(service.durationMinutes),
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
      const url = editingService
        ? `/api/admin/services/${editingService.id}`
        : '/api/admin/services';
      const method = editingService ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          priceKz: Number(form.priceKz),
          durationMinutes: Number(form.durationMinutes),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || 'Erro ao gravar serviço.');
        return;
      }

      await refreshServices();
      setModalOpen(false);
      setFeedback(
        editingService
          ? `Serviço "${form.name}" actualizado! A página pública /barbearia/${barbershopSlug} já mostra o novo preço.`
          : `Serviço "${form.name}" criado e publicado em /barbearia/${barbershopSlug}.`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(service: BarberService) {
    setTogglingId(service.id);
    setFeedback(null);
    const nextActive = service.active === false;
    try {
      const response = await fetch(`/api/admin/services/${service.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: nextActive }),
      });
      if (response.ok) {
        await refreshServices();
        setFeedback(
          nextActive
            ? `Serviço "${service.name}" activado e visível em /barbearia/${barbershopSlug}.`
            : `Serviço "${service.name}" desactivado (ocultado de /barbearia/${barbershopSlug}).`
        );
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(service: BarberService) {
    setDeletingId(service.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/services/${service.id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        await refreshServices();
        setFeedback(`Serviço "${service.name}" removido da lista pública.`);
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Catálogo & Preçário
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Gestão de Serviços
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Qualquer alteração de preço em Kz ou duração actualiza automaticamente a página pública de
            marcação.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-obsidian-950 shadow-gold transition sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Adicionar Serviço</span>
        </button>
      </div>

      {/* Aviso de sincronização automática com a página pública */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-500/25 bg-obsidian-900/80 px-4 py-3 text-xs text-white/75">
        <span className="inline-flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-gold-400" />
          <span>
            Sincronização automática activa com{' '}
            <strong className="text-gold-300">/barbearia/{barbershopSlug}</strong>
          </span>
        </span>
        <Link
          href={`/barbearia/${barbershopSlug}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 font-semibold text-gold-400 hover:text-gold-300"
        >
          <span>Ver Página Pública</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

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

      {/* Lista de Serviços */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {services.map((service) => {
          const isActive = service.active !== false;
          return (
            <article
              key={service.id}
              className={`flex flex-col justify-between rounded-3xl border p-5 transition ${
                isActive
                  ? 'border-white/10 bg-obsidian-900 hover:border-gold-500/35'
                  : 'border-white/5 bg-obsidian-900/50 opacity-70'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-gold-500/35 bg-gold-500/10 text-gold-400">
                      <Scissors className="h-5 w-5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-white">{service.name}</h2>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isActive
                              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                              : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                          }`}
                        >
                          {isActive ? 'Activo' : 'Desactivado'}
                        </span>
                      </div>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-white/55">
                        <Clock className="h-3 w-3 text-gold-400" />
                        {service.durationMinutes} min
                      </span>
                    </div>
                  </div>

                  <span className="text-xl font-bold text-gold-400">
                    {formatKz(service.priceKz)}
                  </span>
                </div>

                {service.description && (
                  <p className="mt-3 text-xs leading-relaxed text-white/60">
                    {service.description}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => openEditModal(service)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-white transition hover:border-gold-500/45 hover:text-gold-300"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Editar</span>
                </button>

                <button
                  type="button"
                  disabled={togglingId === service.id}
                  onClick={() => handleToggleActive(service)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                    isActive
                      ? 'border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                      : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>{isActive ? 'Desactivar' : 'Activar'}</span>
                </button>

                <button
                  type="button"
                  disabled={deletingId === service.id}
                  onClick={() => handleDelete(service)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Apagar</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal Adicionar / Editar Serviço */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-gold-500/35 bg-obsidian-900 p-6 shadow-gold">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="font-display text-xl font-bold text-white">
                {editingService ? 'Editar Serviço' : 'Novo Serviço'}
              </h2>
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
                <label className="mb-1 block text-xs font-semibold text-white/70">
                  Nome do Serviço *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Ex: Corte Degradê VIP"
                  className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-white/70">
                    Preço (Kz) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    step={100}
                    value={form.priceKz}
                    onChange={(e) => setForm((f) => ({ ...f, priceKz: e.target.value }))}
                    className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm font-semibold text-gold-300 outline-none focus:border-gold-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-white/70">
                    Duração *
                  </label>
                  <select
                    value={form.durationMinutes}
                    onChange={(e) => setForm((f) => ({ ...f, durationMinutes: e.target.value }))}
                    className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
                  >
                    {DURATION_OPTIONS.map((minutes) => (
                      <option key={minutes} value={minutes}>
                        {minutes} min
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-white/70">
                  Descrição (opcional)
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Detalhes do serviço..."
                  className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-gold-500"
                />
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
                  {saving ? 'A guardar...' : editingService ? 'Guardar Alterações' : 'Criar Serviço'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
