'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Crown, Lock, Mail, ShieldCheck } from 'lucide-react';

interface SuperAdminLoginFormProps {
  isSupabaseMode: boolean;
}

export function SuperAdminLoginForm({ isSupabaseMode }: SuperAdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doLogin(targetEmail: string, targetPassword: string) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/superadmin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || 'Credenciais de Super Admin inválidas.');
        return;
      }

      router.push(payload.redirectTo || '/admin');
      router.refresh();
    } catch {
      setError('Erro de ligação ao servidor.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    doLogin(email, password);
  }

  return (
    <div className="w-full max-w-md">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 transition hover:text-gold-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Voltar ao site</span>
      </Link>

      <div className="rounded-3xl border border-gold-500/40 bg-obsidian-900 p-6 shadow-gold sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-gold-500/50 bg-gold-500/15 text-gold-400">
            <Crown className="h-7 w-7" />
          </div>
          <span className="mt-4 rounded-full border border-gold-500/35 bg-gold-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-gold-300">
            Acesso Exclusivo da Plataforma
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
            Super Admin <span className="text-gold-400">BARBERPRO</span>
          </h1>
          <p className="mt-1 text-xs text-white/60">
            Gestão global de barbearias, planos de assinatura e activação de contas.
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
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              Email do Super Admin
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
              <Mail className="h-4 w-4 text-gold-400" />
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="superadmin@barberpro.ao"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-white/70"
            >
              Palavra-passe
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-obsidian-950 px-3.5 py-3 focus-within:border-gold-500">
              <Lock className="h-4 w-4 text-gold-400" />
              <input
                id="admin-password"
                type="password"
                required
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
            {loading ? 'A validar acesso...' : 'Entrar no Super Admin'}
          </button>
        </form>

        {!isSupabaseMode && (
          <div className="mt-6 rounded-2xl border border-gold-500/20 bg-obsidian-950/90 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-400">
              Modo Demonstração
            </p>
            <p className="mt-1 text-xs text-white/55">
              Credenciais padrão: <code className="text-gold-300">superadmin@barberpro.ao</code> /{' '}
              <code className="text-gold-300">adminpro2026</code>
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setEmail('superadmin@barberpro.ao');
                setPassword('adminpro2026');
                doLogin('superadmin@barberpro.ao', 'adminpro2026');
              }}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-gold-500/35 bg-gold-500/10 px-3 py-2.5 text-xs font-semibold text-gold-200 transition hover:bg-gold-500/20"
            >
              <ShieldCheck className="h-4 w-4 text-gold-400" />
              <span>Entrar Rapidamente como Super Admin</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
