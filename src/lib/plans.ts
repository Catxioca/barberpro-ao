export type PlanCode = 'basico' | 'pro' | 'premium';

export interface SubscriptionPlan {
  code: PlanCode;
  name: string;
  shortName: string;
  priceKz: number;
  maxBarbers: number | null; // null = ilimitado
  isPopular: boolean;
  tagline: string;
  features: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    code: 'basico',
    name: 'PLANO BÁSICO',
    shortName: 'Básico',
    priceKz: 15000,
    maxBarbers: 3,
    isPopular: false,
    tagline: 'Ideal para barbearias em crescimento que querem organizar a agenda.',
    features: [
      '1 barbearia',
      'Até 3 barbeiros',
      'Marcações ilimitadas',
      'Dashboard básico',
      'Página pública /barbearia/[nome]',
    ],
  },
  {
    code: 'pro',
    name: 'PLANO PRO',
    shortName: 'PRO',
    priceKz: 30000,
    maxBarbers: 10,
    isPopular: true,
    tagline: 'O favorito das barbearias em Angola para faturar mais e zerar faltas.',
    features: [
      'Tudo do Plano Básico',
      'Até 10 barbeiros',
      'Relatórios de 7 e 30 dias',
      'Fecho de Caixa completo',
      'Lembretes automáticos WhatsApp',
    ],
  },
  {
    code: 'premium',
    name: 'PLANO PREMIUM',
    shortName: 'Premium',
    priceKz: 50000,
    maxBarbers: null,
    isPopular: false,
    tagline: 'Para barbearias de alto volume que exigem controlo total e pagamento online.',
    features: [
      'Tudo do Plano PRO',
      'Barbeiros ilimitados',
      'Pagamento online Multicaixa Express',
      'Suporte prioritário no WhatsApp',
      'Personalização dedicada',
    ],
  },
];

export function getPlanByCode(code?: string | null): SubscriptionPlan {
  const found = SUBSCRIPTION_PLANS.find((plan) => plan.code === code);
  return found ?? SUBSCRIPTION_PLANS[0];
}

export function normalizePlanCode(code?: string | null): PlanCode {
  if (code === 'pro' || code === 'premium' || code === 'basico') {
    return code;
  }
  return 'basico';
}
