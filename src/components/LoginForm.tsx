'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Lock, Mail, Scissors, ShieldCheck, UserCheck } from 'lucide-react';

interface LoginFormProps {
  isSupabaseMode: boolean;
}

export function LoginForm({ isSupabaseMode }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitCredentials(targetEmail: string, targetPassword: string) {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || 'Email ou palavra-passe inválidos.');
        return;
      }

      router.push(payload.redirectTo || '/dashboard');
      router.refresh();
    } catch {
      setError('Erro de ligação ao servidor. Verifique a internet e tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitCredentials(email, password);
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

      <div className="rounded-3xl border border-gold-500/30 bg-obsidian-900 p-6 shadow-gold sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-500/45 bg-gold-500/15 text-gold-400">
            <Scissors className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">
            BARBERPRO <span className="text-gold-400">AO</span>
          </h1>
          <p className="mt-1.5 text-sm text-white/60">
            Área reservada para Donos e Barbeiros
          </p>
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
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              Email
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
              <Mail className="h-4 w-4 text-gold-400" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dono@barberpro.ao"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              Palavra-passe
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
              <Lock className="h-4 w-4 text-gold-400" />
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="gold-button mt-2 w-full rounded-xl py-3.5 text-sm font-bold text-obsidian-950 shadow-gold transition disabled:opacity-50"
          >
            {loading ? 'A entrar...' : 'Entrar no Painel'}
          </button>
        </form>

        {!isSupabaseMode ? (
          <div className="mt-6 rounded-2xl border border-gold-500/20 bg-obsidian-950/90 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-400">
              Acesso Rápido (Modo Demonstração)
            </p>
            <p className="mt-1 text-xs text-white/55">
              Sem Supabase configurado, pode testar os 2 perfis directamente:
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail('dono@barberpro.ao');
                  setPassword('barberpro123');
                  submitCredentials('dono@barberpro.ao', 'barberpro123');
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-gold-500/35 bg-gold-500/10 px-3 py-2.5 text-xs font-semibold text-gold-200 transition hover:bg-gold-500/20"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
                <span>Entrar como DONO</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail('mateus@barberpro.ao');
                  setPassword('barberpro123');
                  submitCredentials('mateus@barberpro.ao', 'barberpro123');
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-white/85 transition hover:border-gold-500/40 hover:text-gold-300"
              >
                <UserCheck className="h-3.5 w-3.5 text-gold-400" />
                <span>Entrar como BARBEIRO</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-5 text-center text-xs text-white/45">
            Autenticação segura ligada ao Supabase Auth.
          </p>
        )}
      </div>
    </div>
  );
}
