'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, LogOut, Scissors } from 'lucide-react';

interface AlreadyLoggedInScreenProps {
  userName: string;
  subtitle: string;
  roleLabel: string;
  destinationHref: string;
  destinationLabel: string;
  logoutEndpoint: string;
}

export function AlreadyLoggedInScreen({
  userName,
  subtitle,
  roleLabel,
  destinationHref,
  destinationLabel,
  logoutEndpoint,
}: AlreadyLoggedInScreenProps) {
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleSwitchAccount() {
    setLoggingOut(true);
    try {
      await fetch(logoutEndpoint, { method: 'POST' });
    } finally {
      window.location.reload();
    }
  }

  return (
    <div className="w-full max-w-md">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 transition hover:text-gold-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Voltar ao início</span>
      </Link>

      <div className="rounded-3xl border border-gold-500/35 bg-obsidian-900 p-6 text-center shadow-gold sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/45 bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <Scissors className="h-4 w-4 text-gold-400" />
          <span className="font-display text-lg font-bold text-white">
            BARBERPRO <span className="text-gold-400">AO</span>
          </span>
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold text-white">
          Já tens sessão iniciada
        </h1>

        <p className="mt-2 text-sm text-white/70">
          Sessão activa como <span className="font-semibold text-white">{userName}</span> ({roleLabel})
          {subtitle ? ` — ${subtitle}` : ''}.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href={destinationHref}
            className="gold-button inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-obsidian-950 shadow-gold"
          >
            <span>{destinationLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={handleSwitchAccount}
            disabled={loggingOut}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-semibold text-white/80 transition hover:border-red-500/40 hover:text-red-300 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{loggingOut ? 'A terminar sessão...' : 'Terminar sessão e entrar noutra conta'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
