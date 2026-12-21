import Link from 'next/link';
import { ArrowLeft, ArrowRight, Lock, Scissors, ShieldAlert } from 'lucide-react';

interface AuthRequiredScreenProps {
  title?: string;
  description?: string;
  loginHref?: string;
  loginLabel?: string;
  wrongRole?: {
    currentRoleLabel: string;
    homeHref: string;
    homeLabel: string;
  };
}

export function AuthRequiredScreen({
  title = 'Sessão necessária',
  description = 'Inicie sessão na sua conta para aceder a esta área da barbearia.',
  loginHref = '/login',
  loginLabel = 'Fazer login',
  wrongRole,
}: AuthRequiredScreenProps) {
  return (
    <main className="barber-grid-bg flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-gold-500/35 bg-obsidian-900 p-7 text-center shadow-gold sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-gold-500/45 bg-gold-500/15 text-gold-400">
          {wrongRole ? <ShieldAlert className="h-8 w-8" /> : <Lock className="h-8 w-8" />}
        </div>

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gold-500/35 bg-gold-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gold-300">
          <Scissors className="h-3.5 w-3.5" />
          BARBERPRO AO
        </span>

        <h1 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">{title}</h1>

        <p className="mt-2 text-sm leading-relaxed text-white/65">{description}</p>

        <div className="mt-6 flex flex-col gap-3">
          {wrongRole ? (
            <Link
              href={wrongRole.homeHref}
              className="gold-button inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-obsidian-950 shadow-gold"
            >
              <span>{wrongRole.homeLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href={loginHref}
              className="gold-button inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-obsidian-950 shadow-gold"
            >
              <span>{loginLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}

          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-semibold text-white/80 transition hover:border-gold-500/40 hover:text-gold-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar ao início</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
