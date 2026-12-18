'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  Phone,
  Save,
  Scissors,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { ALL_WEEKDAYS, formatWorkingDaysLabel } from '@/lib/format';
import type { BarbershopSettingsData } from '@/lib/management-repository';

interface BarbershopSettingsClientProps {
  initialSettings: BarbershopSettingsData;
}

const HOUR_OPTIONS = Array.from({ length: 19 }, (_, idx) => idx + 6); // 06h até 24h

export function BarbershopSettingsClient({ initialSettings }: BarbershopSettingsClientProps) {
  const [name, setName] = useState(initialSettings.name);
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [whatsapp, setWhatsapp] = useState(initialSettings.whatsapp);
  const [city, setCity] = useState(initialSettings.city);
  const [neighborhood, setNeighborhood] = useState(initialSettings.neighborhood);
  const [openingHour, setOpeningHour] = useState<number>(initialSettings.openingHour);
  const [closingHour, setClosingHour] = useState<number>(initialSettings.closingHour);
  const [workingDays, setWorkingDays] = useState<number[]>(initialSettings.workingDays);
  const [logoUrl, setLogoUrl] = useState<string>(initialSettings.logoUrl ?? '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function toggleDay(dayValue: number) {
    setWorkingDays((prev) => {
      if (prev.includes(dayValue)) {
        if (prev.length === 1) return prev; // Pelo menos 1 dia aberto
        return prev.filter((d) => d !== dayValue);
      }
      return [...prev, dayValue];
    });
  }

  function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Seleccione um ficheiro de imagem válido (PNG, JPG ou WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const size = 144;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Crop centrado quadrado para logo nítido e leve
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        setLogoUrl(compressed);
        setError(null);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    if (closingHour <= openingHour) {
      setError('A hora de fecho deve ser posterior à hora de abertura.');
      setSaving(false);
      return;
    }

    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          tagline,
          whatsapp,
          city,
          neighborhood,
          openingHour,
          closingHour,
          workingDays,
          logoUrl: logoUrl.trim() || null,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || 'Não foi possível guardar as definições.');
        return;
      }

      const updated = payload.settings as BarbershopSettingsData;
      setName(updated.name);
      setTagline(updated.tagline);
      setWhatsapp(updated.whatsapp);
      setCity(updated.city);
      setNeighborhood(updated.neighborhood);
      setOpeningHour(updated.openingHour);
      setClosingHour(updated.closingHour);
      setWorkingDays(updated.workingDays);
      setLogoUrl(updated.logoUrl ?? '');
      setSuccess(
        `Definições guardadas! A tua página pública /barbearia/${updated.slug} já foi actualizada.`
      );
    } catch {
      setError('Falha de ligação ao servidor.');
    } finally {
      setSaving(false);
    }
  }

  const locationPreview = [neighborhood, city].filter(Boolean).join(', ') || 'Luanda';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Personalização da Barbearia
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Definições & Perfil Público
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Edite o nome, slogan, WhatsApp, logo, horário e dias de funcionamento da sua barbearia.
          </p>
        </div>

        <Link
          href={`/barbearia/${initialSettings.slug}`}
          target="_blank"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20"
        >
          <span>Ver Minha Página Pública</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Pré-visualização ao vivo do perfil público */}
      <section className="rounded-3xl border border-gold-500/35 bg-obsidian-900 p-5 shadow-gold">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
          Pré-visualização em /barbearia/{initialSettings.slug}
        </p>
        <div className="flex items-start gap-4">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={name}
              className="h-14 w-14 shrink-0 rounded-2xl border border-gold-500/45 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-gold-500/45 bg-gold-500/15 text-gold-400">
              <Scissors className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold text-white">
              {name || 'Nome da Barbearia'}
            </h2>
            <p className="mt-0.5 text-xs text-white/65">
              {tagline || 'Slogan ou descrição curta da barbearia'}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/55">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-gold-400" />
                {locationPreview}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-gold-400" />
                {String(openingHour).padStart(2, '0')}:00 – {String(closingHour).padStart(2, '0')}
                :00 · {formatWorkingDaysLabel(workingDays)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-gold-400" />
                {whatsapp}
              </span>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-950/40 p-4 text-xs text-red-200 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-200 sm:text-sm"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

      {/* Formulário principal */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-white/10 bg-obsidian-900 p-5 sm:p-7"
      >
        {/* Identidade */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="shop-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              Nome da Barbearia *
            </label>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
              <Store className="h-4 w-4 text-gold-400" />
              <input
                id="shop-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Elite Cuts"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="shop-whatsapp"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              WhatsApp da Barbearia (recebe confirmações) *
            </label>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
              <Phone className="h-4 w-4 text-gold-400" />
              <input
                id="shop-whatsapp"
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+244 923 456 789"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="shop-tagline"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
          >
            Slogan / Descrição Curta
          </label>
          <input
            id="shop-tagline"
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Ex: Os melhores cortes de Luanda"
            className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-gold-500"
          />
        </div>

        {/* Cidade e Bairro */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="shop-city"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              Cidade *
            </label>
            <input
              id="shop-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex: Luanda"
              className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-gold-500"
            />
          </div>

          <div>
            <label
              htmlFor="shop-neighborhood"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              Bairro / Zona
            </label>
            <input
              id="shop-neighborhood"
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Ex: Talatona, Viana, Cazenga, Maianga..."
              className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-gold-500"
            />
          </div>
        </div>

        {/* Horário de Funcionamento */}
        <div className="rounded-2xl border border-white/10 bg-obsidian-950/75 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-400">
            Horário de Funcionamento
          </p>
          <p className="mt-1 text-xs text-white/55">
            A página pública gera os horários disponíveis automaticamente com base neste intervalo.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="open-hour" className="mb-1 block text-xs font-semibold text-white/70">
                Hora de Abertura
              </label>
              <select
                id="open-hour"
                value={openingHour}
                onChange={(e) => setOpeningHour(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-obsidian-900 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-gold-500"
              >
                {HOUR_OPTIONS.filter((h) => h <= 22).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="close-hour"
                className="mb-1 block text-xs font-semibold text-white/70"
              >
                Hora de Fecho
              </label>
              <select
                id="close-hour"
                value={closingHour}
                onChange={(e) => setClosingHour(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-obsidian-900 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-gold-500"
              >
                {HOUR_OPTIONS.filter((h) => h > openingHour).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Dias de Funcionamento */}
        <div className="rounded-2xl border border-white/10 bg-obsidian-950/75 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-400">
              Dias de Funcionamento
            </p>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setWorkingDays([1, 2, 3, 4, 5, 6])}
                className="rounded-full border border-white/15 px-2.5 py-1 text-white/75 hover:border-gold-500/45 hover:text-gold-300"
              >
                Segunda a Sábado
              </button>
              <button
                type="button"
                onClick={() => setWorkingDays([0, 1, 2, 3, 4, 5, 6])}
                className="rounded-full border border-white/15 px-2.5 py-1 text-white/75 hover:border-gold-500/45 hover:text-gold-300"
              >
                Todos os dias
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {ALL_WEEKDAYS.map((day) => {
              const active = workingDays.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleDay(day.value)}
                  className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                    active
                      ? 'border-gold-500 bg-gold-500/15 text-gold-300 shadow-gold'
                      : 'border-white/10 bg-obsidian-900 text-white/40 hover:text-white/75'
                  }`}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        </div>

        {/* Logo / Foto da Barbearia */}
        <div className="rounded-2xl border border-white/10 bg-obsidian-950/75 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-400">
            Logo / Foto da Barbearia
          </p>
          <p className="mt-1 text-xs text-white/55">
            Carregue uma imagem do telemóvel/computador ou cole um link directo da imagem.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-gold-500/40 bg-gold-500/10 px-4 py-2.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20">
              <Upload className="h-4 w-4" />
              <span>Carregar Imagem</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>

            <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/15 bg-obsidian-900 px-3 py-2.5 focus-within:border-gold-500">
              <ImageIcon className="h-4 w-4 shrink-0 text-gold-400" />
              <input
                type="text"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://exemplo.com/logo.png"
                aria-label="Link do logo da barbearia"
                className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/30"
              />
            </div>

            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl('')}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-200 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remover</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-white/10 pt-5">
          <button
            type="submit"
            disabled={saving}
            className="gold-button inline-flex w-full items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-bold text-obsidian-950 shadow-gold transition disabled:opacity-50 sm:w-auto"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'A guardar definições...' : 'Guardar Definições'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
