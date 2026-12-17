import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Scissors,
  Share2,
  Sparkles,
  Star,
  Store,
  Wallet,
} from 'lucide-react';
import { PricingGrid } from '@/components/PricingGrid';

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    icon: Store,
    title: 'Cria a tua Barbearia em 1 Minuto',
    description:
      'Regista o nome da barbearia, cidade e telefone. Recebes na hora o teu link próprio em barberpro-ao.pages.dev/barbearia/tua-barbearia com os serviços prontos.',
  },
  {
    number: '02',
    icon: Share2,
    title: 'Partilha no WhatsApp e Instagram',
    description:
      'Os teus clientes escolhem o serviço, barbeiro, dia e hora pelo telemóvel das 08h às 20h, sem ligações perdidas nem dois clientes na mesma hora.',
  },
  {
    number: '03',
    icon: Wallet,
    title: 'Controla Caixa, Barbeiros e Lembretes',
    description:
      'Acompanha o fecho de caixa em Dinheiro, Multicaixa Express ou TPA, envia lembretes no WhatsApp para amanhã e recupera clientes sumidos.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Antes perdíamos 4 ou 5 clientes por dia por causa de confusão nas mensagens. Com o BARBERPRO AO a nossa agenda fica cheia e os lembretes no WhatsApp reduziram as faltas quase a zero.',
    owner: 'Mestre Domingos Kiala',
    barbershop: 'Barbearia Rei do Degradê',
    location: 'Luanda · Maianga',
  },
  {
    quote:
      'O fecho de caixa separado em Dinheiro, Multicaixa Express e TPA mudou a nossa gestão. Agora sei exactamente quanto cada barbeiro faturou no dia e no mês em Kwanzas.',
    owner: 'Wilson Sebastião',
    barbershop: 'Estúdio Navalha Fina',
    location: 'Viana',
  },
  {
    quote:
      'Os nossos clientes adoram poder marcar pelo telemóvel em 30 segundos e pagar logo no Multicaixa Express. Passámos uma imagem muito mais profissional em Talatona.',
    owner: 'Carlos Mendes',
    barbershop: 'Talatona Barber Club',
    location: 'Talatona',
  },
];

export default function HomePage() {
  const contactWhatsappUrl = `https://wa.me/244923456789?text=${encodeURIComponent(
    'Olá BARBERPRO AO! Quero saber mais sobre o sistema para a minha barbearia.'
  )}`;

  return (
    <main className="barber-grid-bg min-h-screen">
      {/* Navegação superior */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-obsidian-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-500/50 bg-gold-500/15 text-gold-400">
              <Scissors className="h-4 w-4" />
            </span>
            <div>
              <span className="font-display text-lg font-bold tracking-wide text-white">
                BARBERPRO <span className="text-gold-400">AO</span>
              </span>
              <p className="text-[10px] uppercase tracking-[0.22em] text-white/45">
                Angola · SaaS Premium
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-white/70 md:flex">
            <a href="#como-funciona" className="transition hover:text-gold-400">
              Como Funciona
            </a>
            <a href="#precos" className="transition hover:text-gold-400">
              Preços
            </a>
            <a href="#depoimentos" className="transition hover:text-gold-400">
              Depoimentos
            </a>
            <Link href="/barbearia/elite-luanda" className="transition hover:text-gold-400">
              Ver Demo
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-white/85 transition hover:border-gold-500/45 hover:text-gold-300 sm:text-sm"
            >
              Entrar
            </Link>
            <Link
              href="/registar"
              className="gold-button rounded-xl px-4 py-2 text-xs font-bold text-obsidian-950 transition sm:text-sm"
            >
              Criar Grátis
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pb-24 sm:pt-24">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-gold-500/10 px-4 py-1.5 text-xs font-semibold text-gold-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Feito para Barbearias em Angola · Preços em Kz · Multicaixa Express & WhatsApp</span>
        </div>

        <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
          A tua barbearia cheia todos os dias.{' '}
          <span className="gold-gradient-text">Sem faltas. Sem confusão.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
          Marcações online 24h no telemóvel, agenda individual por barbeiro, fecho de caixa em
          Kwanzas, lembretes automáticos no WhatsApp e pagamento via Multicaixa Express — tudo numa
          única plataforma premium.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/registar"
            className="gold-button inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-4 text-base font-extrabold text-obsidian-950 shadow-gold transition active:scale-[0.99] sm:w-auto"
          >
            <span>Criar a Minha Barbearia Grátis</span>
            <ArrowRight className="h-5 w-5" />
          </Link>

          <Link
            href="/barbearia/elite-luanda"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-7 py-4 text-sm font-semibold text-white transition hover:border-gold-500/45 hover:text-gold-300 sm:w-auto"
          >
            <CalendarCheck2 className="h-4 w-4 text-gold-400" />
            <span>Testar Marcação de Exemplo</span>
          </Link>
        </div>

        <div className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/55">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-gold-400" />
            Configuração em 1 minuto
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-gold-400" />
            Zero horários duplicados
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-gold-400" />
            100% optimizado para telemóvel
          </span>
        </div>
      </section>

      {/* COMO FUNCIONA (3 PASSOS) */}
      <section id="como-funciona" className="border-t border-white/10 bg-obsidian-950/60 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
              Simples e Rápido
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              Como Funciona em 3 Passos
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <article
                key={step.number}
                className="rounded-3xl border border-white/10 bg-obsidian-900 p-6 transition hover:border-gold-500/40"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gold-500/40 bg-gold-500/15 text-gold-400">
                    <step.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-3xl font-bold text-white/15">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* PREÇOS (OS 3 PLANOS) */}
      <section id="precos" className="border-t border-white/10 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
              Planos de Assinatura
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              Preços Claros em Kwanzas (Kz)
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/60">
              Escolha o plano certo para o tamanho da sua equipa e faça upgrade quando precisar.
            </p>
          </div>

          <div className="mt-12">
            <PricingGrid />
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/planos"
              className="text-xs font-semibold text-gold-400 underline-offset-4 hover:underline"
            >
              Ver página completa de planos e detalhes →
            </Link>
          </div>
        </div>
      </section>

      {/* DEPOIMENTOS (LUANDA, VIANA, TALATONA) */}
      <section id="depoimentos" className="border-t border-white/10 bg-obsidian-950/60 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-400">
              Barbearias em Angola
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              Quem usa o BARBERPRO AO recomenda
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <article
                key={item.barbershop}
                className="flex flex-col justify-between rounded-3xl border border-white/10 bg-obsidian-900 p-6"
              >
                <div>
                  <div className="flex items-center gap-1 text-gold-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-gold-400" />
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-white/80">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div className="mt-6 border-t border-white/10 pt-4">
                  <p className="text-sm font-bold text-white">{item.owner}</p>
                  <p className="text-xs font-semibold text-gold-400">{item.barbershop}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/50">
                    <MapPin className="h-3 w-3 text-gold-400" />
                    {item.location}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL + RODAPÉ COM WHATSAPP DE CONTACTO */}
      <footer className="border-t border-gold-500/20 bg-obsidian-950 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-gold-500/35 bg-obsidian-900 p-7 text-center shadow-gold md:flex-row md:text-left">
            <div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Pronto para encher a tua barbearia todos os dias?
              </h2>
              <p className="mt-1 text-sm text-white/60">
                Cria a tua conta agora ou fala connosco directamente no WhatsApp.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/registar"
                className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold text-obsidian-950"
              >
                <span>Criar a Minha Barbearia Grátis</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={contactWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp de Contacto</span>
              </a>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row">
            <div className="flex items-center gap-2">
              <Scissors className="h-4 w-4 text-gold-400" />
              <span className="font-display font-bold text-white">BARBERPRO AO</span>
              <span>· SaaS para Barbearias em Angola</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link href="/registar" className="hover:text-gold-400">
                Registar Barbearia
              </Link>
              <Link href="/planos" className="hover:text-gold-400">
                Planos
              </Link>
              <Link href="/login" className="hover:text-gold-400">
                Entrar
              </Link>
              <Link href="/admin/login" className="hover:text-gold-400">
                Super Admin
              </Link>
              <a
                href={contactWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                +244 923 456 789
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
