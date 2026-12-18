# BARBERPRO AO 💈🇦🇴

**SaaS para Barbearias em Angola — Marcações, Barbeiros, Caixa e Clientes.**

Aplicação web premium (preto, dourado e branco), desenhada mobile-first em Português de Angola com preços em **Kwanzas (Kz)**, pronta para base de dados **Supabase** e publicação em **Cloudflare Pages**.

---

## ✨ O que está incluído na Fase 1

- **Estrutura inicial completa** com Next.js 14 (App Router), TypeScript e Tailwind CSS.
- **Página pública de marcação `/barbearia/[nome]`** (ex.: `/barbearia/elite-luanda`, `/barbearia/rei-da-navalha`).
- **Serviços pré-configurados em Kwanzas (Kz):**
  - **Corte Simples** — `3.000 Kz`
  - **Corte + Barba** — `5.000 Kz`
  - **Barba** — `2.500 Kz`
  - **Pintura** — `7.000 Kz`
- **Fluxo de marcação em 6 passos:**
  `Serviço → Barbeiro → Data → Hora → Nome + Telefone → Confirmar Marcação`
- **Regras de negócio garantidas:**
  - **Proibição de marcações duplicadas no mesmo horário para o mesmo barbeiro**, validada na interface, na API (`HTTP 409 Conflict`) e por índice único no PostgreSQL/Supabase.
  - **Horário de funcionamento das 08:00 às 20:00** com intervalos de **30 minutos** (última marcação às `19:30`, fuso horário de referência `Africa/Luanda`).
  - Validação de número de telemóvel angolano (`+244 9XX XXX XXX`) e botão de comprovativo via WhatsApp.
- **Modo Dual (Supabase + Demonstração):** funciona imediatamente sem credenciais (modo demonstração) e liga-se automaticamente ao Supabase assim que as variáveis de ambiente forem definidas.

---

## ✨ O que está incluído na Fase 2 (Dashboard do Dono + Gestão)

- **Autenticação e Permissões (`/login`):**
  - Login com email e palavra-passe integrado com **Supabase Auth** (+ contas de demonstração quando sem credenciais Supabase).
  - 2 perfis de acesso protegidos por Middleware Edge e verificação de sessão:
    - **DONO** → redireccionado para `/dashboard` (acesso a `/dashboard`, `/barbeiros`, `/servicos`).
    - **BARBEIRO** → redireccionado para `/minha-agenda`.
- **Dashboard do Dono (`/dashboard`):**
  - 4 cards no topo: **Faturação Hoje**, **Cortes Hoje**, **Marcações Pendentes** e **Clientes Totais**.
  - Lista de marcações do dia com filtros por **barbeiro** e por **status**, e acções **Confirmar / Concluir / Cancelar**.
  - Ao clicar **Concluir**, o valor entra automaticamente no **caixa do dia** (`cash_entries`).
- **Gestão de Barbeiros (`/barbeiros`):**
  - Listagem com foto, nome, telefone, especialidade e faturação **Hoje** e **Este Mês** em Kz.
  - Adicionar, editar e desactivar/reactivar barbeiros.
- **Gestão de Serviços (`/servicos`):**
  - Adicionar, editar (preço em Kz e duração) e remover serviços, actualizando automaticamente a página pública `/barbearia/[nome]`.
- **Minha Agenda do Barbeiro (`/minha-agenda`):**
  - Lista apenas as marcações do barbeiro autenticado ordenadas por hora, com botões **Confirmar / Cancelar / Concluir**.
  - Bloqueio de horários (**Almoço / Folga**) que passam imediatamente a aparecer como **Ocupado** na página pública `/barbearia/[nome]`.

### Contas de Demonstração (sem Supabase configurado)

| Perfil | Email | Palavra-passe | Destino |
| --- | --- | --- | --- |
| **DONO** | `dono@barberpro.ao` | `barberpro123` | `/dashboard` |
| **BARBEIRO** | `mateus@barberpro.ao` | `barberpro123` | `/minha-agenda` |

---

## ✨ O que está incluído na Fase 3 (Caixa + Clientes + Relatórios)

- **Página Clientes (`/clientes`):**
  - Lista com nome, telefone, última visita, total de cortes e total gasto em Kz.
  - Pesquisa por nome ou telefone, filtro para clientes sumidos (`> 3 semanas`), modal com histórico completo de marcações e botão directo WhatsApp: `"Olá [nome], já faz tempo que não cortas, queres marcar?"`.
- **Página Caixa (`/caixa`):**
  - Fecho de caixa do dia com total faturado hoje, total por barbeiro e separação por forma de pagamento (**Dinheiro**, **Multicaixa Express**, **TPA**).
  - Ao clicar **Concluir** (tanto no Dashboard como em `/minha-agenda`), escolhe-se a forma de pagamento antes de finalizar e o pagamento entra automaticamente no caixa do dia.
- **Relatórios (`/relatorios`):**
  - Gráfico de faturação dos últimos **7 dias** e **30 dias**, **Top 3 barbeiros do mês**, **Top 3 serviços mais pedidos** e exportação do relatório do dia em texto para partilhar no **WhatsApp**.
- **Notificação de Cliente Sumido no Dashboard (`/dashboard`):**
  - Banner automático indicando quantos clientes não cortam há mais de 3 semanas, com botão directo para `/clientes?filtro=sumidos`.

---

## ✨ O que está incluído na Fase 4 (Pagamento Online + Lembretes WhatsApp)

- **Pagamento Online na Marcação (`/barbearia/[nome]`):**
  - Opções **Pagar no Local (padrão)** e **Pagar Agora com Multicaixa Express**.
  - Ao escolher Multicaixa Express, mostra a instrução de PIN, processa via `/api/pagamento/multicaixa` (`src/lib/payments.ts` → `processPayment()` em modo teste com `"Pagamento simulado aprovado"`), marca `payment_status = 'pago'` e deixa a marcação logo como **Confirmada**.
  - No **Caixa (`/caixa`)**, cada pagamento indica claramente se foi **Online** ou **No Local**.
- **Confirmação por WhatsApp na Página Pública:**
  - Botão grande verde **"Confirmar no WhatsApp da Barbearia"** com mensagem automática pronta com serviço, data, hora, barbeiro e nome do cliente.
- **Lembretes Automáticos WhatsApp (`/lembretes`):**
  - Página protegida do Dono com todas as marcações de amanhã, botão individual **"Enviar Lembrete"** com mensagem pronta e botão **"Enviar para Todos de Amanhã"** com fila de links WhatsApp um por um.

---

## ✨ O que está incluído na Fase 5 (Super Admin + Planos + Lançamento)

- **Super Admin (`/admin` + login separado `/admin/login`):**
  - Dashboard global com Total de Barbearias, Total de Marcações hoje em todas as barbearias, Faturação total da plataforma e Activas / Bloqueadas.
  - Lista de todas as barbearias com nome, dono, telefone, cidade, plano (alterável), data de registo, status e botão **Bloquear / Desbloquear** (ao bloquear, suspende o acesso ao dashboard e mostra *"Barbearia temporariamente indisponível"* em `/barbearia/[nome]`).
  - Credenciais padrão em modo demonstração: `superadmin@barberpro.ao` / `adminpro2026` (configurável via `SUPER_ADMIN_EMAIL` e `SUPER_ADMIN_PASSWORD`).
- **Registo de Nova Barbearia (`/registar`):**
  - Cria automaticamente a conta da barbearia, a página pública `/barbearia/[nome-da-barbearia]` e os 4 serviços padrão em Kz, exibindo *"Parabéns! A tua página é: barberpro-ao.pages.dev/barbearia/[nome]"*.
- **Planos de Assinatura (`/planos`) + Limites por Plano:**
  - **Básico** (`15.000 Kz/mês`, até 3 barbeiros), **PRO** (`30.000 Kz/mês`, até 10 barbeiros — **Mais Popular**), **Premium** (`50.000 Kz/mês`, barbeiros ilimitados).
  - Ao tentar adicionar o 4.º barbeiro no Plano Básico, bloqueia e avisa: *"Faz upgrade para o Plano PRO para adicionar mais barbeiros"*.
- **Landing Page Comercial (`/`):**
  - Hero de lançamento, Como Funciona (3 passos), Preços (3 planos), Depoimentos (Luanda, Viana, Talatona) e rodapé com WhatsApp de contacto.

---

## ✨ O que está incluído na Fase 6 (Perfil, Horários e Preços 100% por Barbearia)

- **Nova Página Definições (`/definicoes`, só DONO):**
  - Edição de Nome da Barbearia, Slogan/Descrição, WhatsApp da barbearia (que recebe as confirmações de marcação), Cidade/Bairro, Hora de Abertura e Fecho personalizadas (ex.: `08h–22h` ou `09h–20h`), Dias de Funcionamento e Logo/Foto (upload simples ou URL).
- **Serviços 100% Isolados por Barbearia (`/servicos`):**
  - Cada barbearia mantém os seus próprios serviços, nomes, preços em Kz e durações sem interferir noutras barbearias.
  - Suporte completo a **Adicionar, Editar nome/preço/duração, Activar/Desactivar e Apagar**.
- **Barbeiros Isolados por Barbearia (`/barbeiros`):**
  - Cada barbeiro pertence exclusivamente à sua barbearia, com edição de nome, telefone e especialidade.
- **Página Pública Personalizada (`/barbearia/[nome]`):**
  - Mostra nome, logo/foto, slogan, cidade/bairro, horário e dias reais da barbearia, e aviso automático **"Fechado agora, abre às XXh"** quando fora do horário de funcionamento.

---

## 🛠️ Tecnologias

- **Framework:** [Next.js 14](https://nextjs.org/) (App Router + Edge Runtime)
- **Linguagem:** TypeScript
- **Estilos:** Tailwind CSS + Lucide Icons
- **Base de Dados:** [Supabase](https://supabase.com/) (PostgreSQL + RLS)
- **Alojamento:** [Cloudflare Pages](https://pages.cloudflare.com/) via `@cloudflare/next-on-pages`

---

## 📁 Estrutura do Projeto

```text
barberpro-ao/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── appointments/route.ts    # POST: validação e criação de marcações (bloqueia duplicados)
│   │   │   └── availability/route.ts    # GET: horários ocupados por barbeiro e data
│   │   ├── barbearia/[nome]/page.tsx    # Página pública de marcação da barbearia
│   │   ├── globals.css                  # Tema preto, dourado e branco
│   │   ├── layout.tsx                   # Layout raiz (pt-AO)
│   │   └── page.tsx                     # Página inicial BARBERPRO AO
│   ├── components/
│   │   ├── BarbershopLauncher.tsx       # Acesso rápido a /barbearia/[nome]
│   │   └── BookingFlow.tsx              # Fluxo interactivo de marcação em 6 passos
│   ├── lib/
│   │   ├── booking-repository.ts        # Camada de dados (Supabase + fallback demo)
│   │   ├── constants.ts                 # Serviços, barbeiros e horários (08h-20h)
│   │   ├── format.ts                    # Formatação Kz, datas PT-AO, telemóvel +244 e slots
│   │   └── supabase.ts                  # Cliente Supabase
│   └── types/
│       └── booking.ts                   # Tipos TypeScript
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql       # Tabelas, índice anti-duplicação, RLS e seed
├── wrangler.toml                        # Configuração Cloudflare Pages (nodejs_compat)
├── .env.example                         # Modelo de variáveis de ambiente
└── README.md
```

---

## 🚀 Como Correr o Projeto Localmente

### 1. Pré-requisitos

- **Node.js 18.17+** ou **20+**
- **npm 9+**

### 2. Clonar o repositório e instalar dependências

```bash
git clone https://github.com/Catxioca/barberpro-ao.git
cd barberpro-ao
npm install
```

### 3. Configurar variáveis de ambiente (opcional para teste rápido)

Copie o ficheiro de exemplo:

```bash
cp .env.example .env.local
```

No Windows (PowerShell):

```powershell
Copy-Item .env.example .env.local
```

Edite `.env.local` com as chaves do seu projeto Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA-CHAVE-ANON-PUBLICA
```

> **Nota:** Se deixar `.env.local` por preencher, o projeto corre automaticamente em **Modo Demonstração** para poder testar imediatamente o fluxo completo de marcação.

### 4. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

Abra no navegador:
- Página inicial: `http://localhost:3000`
- Página pública de marcação de demonstração: `http://localhost:3000/barbearia/elite-luanda`

---

## 🗄️ Como Configurar o Supabase

1. Crie um projeto gratuito em [supabase.com](https://supabase.com/).
2. No painel do Supabase, vá a **SQL Editor → New Query**.
3. Copie e execute todo o conteúdo do ficheiro [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
   - Cria as tabelas `barbershops`, `services`, `barbers` e `appointments`.
   - Cria o índice único `idx_unique_active_barber_slot` que impede duas marcações activas no mesmo horário para o mesmo barbeiro.
   - Configura as políticas de **Row Level Security (RLS)**.
   - Insere a barbearia de exemplo `elite-luanda` com os 4 serviços em Kz e 3 barbeiros.
4. De seguida, execute [`supabase/migrations/002_fase2.sql`](./supabase/migrations/002_fase2.sql).
   - Adiciona colunas `phone`, `photo_url` e `email` em `barbers`, e expande os estados de `appointments`.
   - Cria `user_profiles` (permissões `dono` e `barbeiro`), `cash_entries` (caixa automático ao concluir marcação) e `barber_blocks` (bloqueios de Almoço/Folga).
   - Configura o trigger automático de caixa e as políticas RLS da Fase 2.
5. Por fim, execute [`supabase/migrations/003_fase3.sql`](./supabase/migrations/003_fase3.sql), [`supabase/migrations/004_fase4.sql`](./supabase/migrations/004_fase4.sql), [`supabase/migrations/005_fase5.sql`](./supabase/migrations/005_fase5.sql), [`supabase/migrations/006_fase6.sql`](./supabase/migrations/006_fase6.sql) e [`supabase/migrations/007_fix_register_rls.sql`](./supabase/migrations/007_fix_register_rls.sql).
   - `003_fase3.sql`: adiciona `payment_method` (`dinheiro`, `multicaixa_express`, `tpa`) e índices de analítica.
   - `004_fase4.sql`: adiciona `payment_status` (`pendente`, `pago`, `pago_no_local`), `payment_channel` (`online`, `local`), `payment_reference` e trigger de entrada automática no caixa para pagamentos online.
   - `005_fase5.sql`: cria a tabela `subscription_plans`, adiciona `owner_name`, `owner_email`, `city`, `plan_code` e `status` em `barbershops`, e habilita o perfil `super_admin`.
   - `006_fase6.sql`: adiciona `whatsapp`, `neighborhood`, `logo_url`, `working_days` em `barbershops`, permite horários dinâmicos (06h–24h) e política RLS para o dono editar a sua barbearia.
   - `007_fix_register_rls.sql`: garante de forma idempotente todas as colunas e políticas RLS necessárias ao registo em `/api/register`.
6. Em **Project Settings → API**, copie o **Project URL**, a chave **anon public** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) e a chave **service_role** (`SUPABASE_SERVICE_ROLE_KEY`, apenas no servidor — obrigatória no Vercel/Cloudflare Pages para `/api/register`).

---

## ☁️ Como Publicar no Cloudflare Pages

O projeto já inclui `runtime = 'edge'` nas rotas dinâmicas/API, `images.unoptimized = true` no `next.config.mjs` e `wrangler.toml` configurado.

### Passo a passo no painel Cloudflare

1. Aceda ao [Cloudflare Dashboard](https://dash.cloudflare.com/) e vá a **Workers & Pages → Create → Pages → Connect to Git**.
2. Seleccione o repositório **`Catxioca/barberpro-ao`** e a branch **`main`**.
3. Configure as definições de build:
   - **Framework preset:** `Next.js`
   - **Build command:** `npx @cloudflare/next-on-pages@1`
   - **Build output directory:** `.vercel/output/static`
4. Em **Environment variables** (Production e Preview), adicione:
   - `NODE_VERSION` = `20`
   - `NEXT_PUBLIC_SUPABASE_URL` = *(URL do seu projeto Supabase)*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = *(Chave anon pública do Supabase)*
5. Em **Settings → Functions → Compatibility flags**, garanta que está activa a flag:
   - `nodejs_compat` (tanto em **Production** como em **Preview**).
6. Clique em **Save and Deploy**.

Em poucos minutos a sua aplicação estará publicada em `https://barberpro-ao.pages.dev` e acessível em:
- `https://barberpro-ao.pages.dev/barbearia/elite-luanda`

### Testar build Cloudflare localmente (opcional)

```bash
npm run pages:build
```

---

## 🧪 Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor local de desenvolvimento |
| `npm run build` | Compila a aplicação Next.js para produção |
| `npm run start` | Inicia o build de produção localmente |
| `npm run typecheck` | Verifica erros de TypeScript (`tsc --noEmit`) |
| `npm run lint` | Executa ESLint (`next lint`) |
| `npm run pages:build` | Gera o bundle compatível com Cloudflare Pages |
