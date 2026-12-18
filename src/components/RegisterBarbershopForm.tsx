'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  Mail,
  MapPin,
  Phone,
  Scissors,
  Store,
  User,
} from 'lucide-react';
import { formatKz, normalizeSlug } from '@/lib/format';
import { SUBSCRIPTION_PLANS, type PlanCode } from '@/lib/plans';
import type { RegisterBarbershopResult } from '@/types/platform';

interface RegisterBarbershopFormProps {
  initialPlanCode?: PlanCode;
}

const ANGOLA_CITIES = [
  'Luanda',
  'Talatona',
  'Viana',
  'Kilamba',
  'Benguela',
  'Lobito',
  'Huambo',
  'Lubango',
  'Cabinda',
];

export function RegisterBarbershopForm({
  initialPlanCode = 'basico',
}: RegisterBarbershopFormProps) {
  const [barbershopName, setBarbershopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Luanda');
  const [password, setPassword] = useState('');
  const [planCode, setPlanCode] = useState<PlanCode>(initialPlanCode);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<RegisterBarbershopResult | null>(null);
  const [copied, setCopied] = useState(false);

  const previewSlug = useMemo(
    () => (barbershopName.trim() ? normalizeSlug(barbershopName) : 'minha-barbearia'),
    [barbershopName]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barbershopName,
          ownerName,
          phone,
          email,
          city,
          password,
          planCode,
        }),
      });

      const rawText = await response.text();
      let payload: Record<string, unknown> = {};
      try {
        payload = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
      } catch {
        payload = { error: rawText || `Erro HTTP ${response.status} ao comunicar com o servidor.` };
      }

      if (!response.ok) {
        const baseError =
          typeof payload.error === 'string' && payload.error.trim()
            ? payload.error
            : `Não foi possível criar a barbearia (HTTP ${response.status}).`;
        const extraDetails =
          typeof payload.details === 'string' && payload.details.trim()
            ? ` — ${payload.details}`
            : '';
        setError(`${baseError}${extraDetails}`);
        return;
      }

      setCreated(payload as unknown as RegisterBarbershopResult);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('Falha de ligação ao servidor. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyUrl() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(`https://${created.publicUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  if (created) {
    return (
      <div className="w-full max-w-lg rounded-3xl border border-gold-500/45 bg-obsidian-900 p-6 text-center shadow-gold sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/45 bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <span className="mt-4 inline-block rounded-full border border-gold-500/35 bg-gold-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-gold-300">
          Barbearia Criada com Sucesso
        </span>

        <h1 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">
          {created.message}
        </h1>

        <p className="mt-2 text-sm text-white/65">
          Já criámos automaticamente os 4 serviços padrão (Corte Simples 3.000 Kz, Corte + Barba
          5.000 Kz, Barba 2.500 Kz e Pintura 7.000 Kz) e a sua conta de Dono.
        </p>

        <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-gold-500/35 bg-obsidian-950 px-4 py-3 text-left">
          <span className="truncate font-mono text-xs font-semibold text-gold-300 sm:text-sm">
            {created.publicUrl}
          </span>
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold text-white hover:border-gold-500/45"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href={created.publicPath}
            className="gold-button inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-obsidian-950"
          >
            <span>Abrir Minha Página Pública</span>
            <ExternalLink className="h-4 w-4" />
          </Link>

          <Link
            href="/login"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-white transition hover:border-gold-500/45 hover:text-gold-300"
          >
            <span>Entrar no Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-xl">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 transition hover:text-gold-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Voltar ao início</span>
      </Link>

      <div className="rounded-3xl border border-gold-500/35 bg-obsidian-900 p-6 shadow-gold sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-500/45 bg-gold-500/15 text-gold-400">
            <Scissors className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
              Comece em 1 Minuto
            </p>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Registar Nova Barbearia
            </h1>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-950/40 p-3.5 text-xs text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="barbershopName"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              Nome da Barbearia *
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
              <Store className="h-4 w-4 text-gold-400" />
              <input
                id="barbershopName"
                type="text"
                required
                value={barbershopName}
                onChange={(e) => setBarbershopName(e.target.value)}
                placeholder="Ex: Rei do Degradê"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-gold-300/80">
              Link público: barberpro-ao.pages.dev/barbearia/{previewSlug}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ownerName"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
              >
                Nome do Dono *
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
                <User className="h-4 w-4 text-gold-400" />
                <input
                  id="ownerName"
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Ex: José Manuel"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="city"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
              >
                Cidade *
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
                <MapPin className="h-4 w-4 text-gold-400" />
                <input
                  id="city"
                  list="angola-cities"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Luanda"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                />
                <datalist id="angola-cities">
                  {ANGOLA_CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="phone"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
              >
                Telefone (Angola) *
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
                <Phone className="h-4 w-4 text-gold-400" />
                <span className="border-r border-white/15 pr-2 text-xs font-semibold text-gold-300">
                  +244
                </span>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="923 456 789"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
              >
                Email *
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
                <Mail className="h-4 w-4 text-gold-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dono@barbearia.ao"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
              >
                Palavra-passe *
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
                <Lock className="h-4 w-4 text-gold-400" />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="planCode"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
              >
                Plano Inicial
              </label>
              <select
                id="planCode"
                value={planCode}
                onChange={(e) => setPlanCode(e.target.value as PlanCode)}
                className="w-full rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 text-sm font-semibold text-gold-300 outline-none focus:border-gold-500"
              >
                {SUBSCRIPTION_PLANS.map((plan) => (
                  <option key={plan.code} value={plan.code}>
                    {plan.shortName} — {formatKz(plan.priceKz)}/mês
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="gold-button mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-obsidian-950 shadow-gold transition disabled:opacity-50"
          >
            <span>{submitting ? 'A criar a tua barbearia...' : 'Criar a Minha Barbearia Agora'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-xs text-white/50">
            Já tens conta?{' '}
            <Link href="/login" className="font-semibold text-gold-400 hover:text-gold-300">
              Entrar no Dashboard
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
