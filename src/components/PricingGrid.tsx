import Link from 'next/link';
import { ArrowRight, Check, Crown, Sparkles } from 'lucide-react';
import { formatKz } from '@/lib/format';
import { SUBSCRIPTION_PLANS } from '@/lib/plans';

export function PricingGrid() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {SUBSCRIPTION_PLANS.map((plan) => (
        <article
          key={plan.code}
          className={`relative flex flex-col justify-between rounded-3xl border p-6 transition sm:p-7 ${
            plan.isPopular
              ? 'border-gold-500 bg-obsidian-900 shadow-gold'
              : 'border-white/10 bg-obsidian-900/85 hover:border-gold-500/40'
          }`}
        >
          {plan.isPopular && (
            <span className="absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-gold-300 bg-gold-500 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-obsidian-950 shadow-gold">
              <Sparkles className="h-3.5 w-3.5" />
              Mais Popular
            </span>
          )}

          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-bold text-white">{plan.name}</h3>
              {plan.code === 'premium' && <Crown className="h-5 w-5 text-gold-400" />}
            </div>

            <p className="mt-2 text-xs leading-relaxed text-white/60">{plan.tagline}</p>

            <div className="mt-5 flex items-baseline gap-1.5 border-y border-white/10 py-4">
              <span className="text-3xl font-extrabold text-gold-400">
                {formatKz(plan.priceKz)}
              </span>
              <span className="text-xs font-medium text-white/50">/ mês</span>
            </div>

            <ul className="mt-5 space-y-3 text-sm text-white/85">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/15 text-gold-400">
                    <Check className="h-3 w-3" />
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href={`/registar?plano=${plan.code}`}
            className={`mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition ${
              plan.isPopular
                ? 'gold-button text-obsidian-950 shadow-gold'
                : 'border border-gold-500/35 bg-gold-500/10 text-gold-200 hover:bg-gold-500/20'
            }`}
          >
            <span>Escolher {plan.shortName}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </article>
      ))}
    </div>
  );
}
