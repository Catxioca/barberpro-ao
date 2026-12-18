'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  CalendarClock,
  Contact,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Scissors,
  Settings,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type { AuthSession } from '@/types/management';

interface PortalShellProps {
  session: AuthSession;
  children: ReactNode;
}

export function PortalShell({ session, children }: PortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems =
    session.role === 'dono'
      ? [
          { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { href: '/caixa', label: 'Caixa', icon: Wallet },
          { href: '/clientes', label: 'Clientes', icon: Contact },
          { href: '/lembretes', label: 'Lembretes', icon: Bell },
          { href: '/relatorios', label: 'Relatórios', icon: BarChart3 },
          { href: '/barbeiros', label: 'Barbeiros', icon: Users },
          { href: '/servicos', label: 'Serviços', icon: Sparkles },
          { href: '/definicoes', label: 'Definições', icon: Settings },
        ]
      : [{ href: '/minha-agenda', label: 'Minha Agenda', icon: CalendarClock }];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
      router.refresh();
    }
  }

  return (
    <div className="barber-grid-bg min-h-screen pb-24 md:pb-10">
      {/* Cabeçalho principal */}
      <header className="sticky top-0 z-30 border-b border-gold-500/20 bg-obsidian-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={session.role === 'dono' ? '/dashboard' : '/minha-agenda'}
              className="flex items-center gap-2.5"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-500/45 bg-gold-500/15 text-gold-400">
                <Scissors className="h-4 w-4" />
              </span>
              <div>
                <span className="font-display text-base font-bold tracking-wide text-white sm:text-lg">
                  BARBERPRO <span className="text-gold-400">AO</span>
                </span>
                <p className="text-[10px] text-white/50">{session.barbershopName}</p>
              </div>
            </Link>

            {/* Navegação Desktop */}
            <nav
              className="ml-3 hidden items-center gap-1 lg:flex"
              aria-label="Navegação principal"
            >
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border border-gold-500/50 bg-gold-500/15 text-gold-300'
                        : 'border border-transparent text-white/65 hover:border-white/10 hover:text-white'
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href={`/barbearia/${session.barbershopSlug}`}
              target="_blank"
              className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-white/75 transition hover:border-gold-500/40 hover:text-gold-300 sm:inline-flex"
            >
              <span>Página Pública</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-white">{session.fullName}</p>
              <span className="inline-block rounded-full border border-gold-500/35 bg-gold-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-300">
                {session.role === 'dono' ? 'Dono' : 'Barbeiro'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/80 transition hover:border-red-500/40 hover:text-red-300 disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{loggingOut ? 'A sair...' : 'Sair'}</span>
            </button>
          </div>
        </div>

        {/* Sub-barra tablet (md até lg) */}
        <nav
          aria-label="Navegação secundária"
          className="hidden border-t border-white/10 px-4 py-2 md:flex lg:hidden"
        >
          <div className="mx-auto flex w-full max-w-6xl items-center gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border border-gold-500/50 bg-gold-500/15 text-gold-300'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  <item.icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Conteúdo principal */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      {/* Navegação inferior mobile */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-gold-500/20 bg-obsidian-950/95 px-2 py-2 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-w-[58px] flex-1 flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition ${
                  active ? 'bg-gold-500/10 text-gold-400' : 'text-white/55'
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
