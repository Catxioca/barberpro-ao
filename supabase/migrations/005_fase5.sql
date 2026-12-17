-- ============================================================================
-- BARBERPRO AO - Migração Fase 5 (Super Admin, Planos de Assinatura e Registo)
-- Compatível com as Fases 1, 2, 3 e 4 sem quebrar dados ou políticas existentes
-- ============================================================================

-- 1. Tabela de Planos de Assinatura
create table if not exists public.subscription_plans (
  code text primary key check (code in ('basico', 'pro', 'premium')),
  name text not null,
  price_kz integer not null check (price_kz >= 0),
  max_barbers integer, -- null = ilimitado
  is_popular boolean not null default false,
  features jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

insert into public.subscription_plans (code, name, price_kz, max_barbers, is_popular, features)
values
  (
    'basico',
    'Plano Básico',
    15000,
    3,
    false,
    '["1 barbearia", "Até 3 barbeiros", "Marcações ilimitadas", "Dashboard básico"]'::jsonb
  ),
  (
    'pro',
    'Plano PRO',
    30000,
    10,
    true,
    '["Tudo do Plano Básico", "Até 10 barbeiros", "Relatórios completos", "Fecho de Caixa", "Lembretes WhatsApp"]'::jsonb
  ),
  (
    'premium',
    'Plano Premium',
    50000,
    null,
    false,
    '["Tudo do Plano PRO", "Barbeiros ilimitados", "Pagamento online Multicaixa Express", "Suporte prioritário"]'::jsonb
  )
on conflict (code) do update
set
  name = excluded.name,
  price_kz = excluded.price_kz,
  max_barbers = excluded.max_barbers,
  is_popular = excluded.is_popular,
  features = excluded.features;

-- 2. Campos de SaaS multi-barbearia em barbershops (dono, cidade, plano, status)
alter table public.barbershops
  add column if not exists owner_name text not null default 'Administrador',
  add column if not exists owner_email text,
  add column if not exists city text not null default 'Luanda',
  add column if not exists plan_code text not null default 'basico' references public.subscription_plans(code),
  add column if not exists status text not null default 'ativa';

alter table public.barbershops
  drop constraint if exists barbershops_status_check;

alter table public.barbershops
  add constraint barbershops_status_check
  check (status in ('ativa', 'bloqueada'));

update public.barbershops
set
  owner_name = 'António Sebastião',
  owner_email = 'dono@barberpro.ao',
  city = 'Luanda',
  plan_code = 'basico',
  status = 'ativa'
where slug = 'elite-luanda';

-- 3. Permitir perfil super_admin em user_profiles
alter table public.user_profiles
  alter column barbershop_id drop not null;

alter table public.user_profiles
  drop constraint if exists user_profiles_role_check;

alter table public.user_profiles
  add constraint user_profiles_role_check
  check (role in ('dono', 'barbeiro', 'super_admin'));

-- 4. Políticas RLS para Planos, Registo e Super Admin
alter table public.subscription_plans enable row level security;

drop policy if exists "Leitura pública de planos" on public.subscription_plans;
create policy "Leitura pública de planos"
  on public.subscription_plans for select
  using (true);

-- Permitir leitura pública de barbearias (incluindo estado bloqueada para mostrar mensagem adequada)
drop policy if exists "Leitura pública de barbearias activas" on public.barbershops;
create policy "Leitura pública de barbearias"
  on public.barbershops for select
  using (active = true);

-- Super Admin tem controlo total sobre barbearias, marcações e caixa da plataforma
drop policy if exists "Super admin gere todas as barbearias" on public.barbershops;
create policy "Super admin gere todas as barbearias"
  on public.barbershops for all
  using (public.bp_current_role() = 'super_admin')
  with check (public.bp_current_role() = 'super_admin');

drop policy if exists "Super admin lê todo o caixa da plataforma" on public.cash_entries;
create policy "Super admin lê todo o caixa da plataforma"
  on public.cash_entries for select
  using (public.bp_current_role() = 'super_admin');

-- Utilizador autenticado pode criar a sua própria barbearia no registo
drop policy if exists "Utilizador autenticado cria barbearia no registo" on public.barbershops;
create policy "Utilizador autenticado cria barbearia no registo"
  on public.barbershops for insert
  with check (auth.uid() is not null);

drop policy if exists "Utilizador autenticado cria o próprio perfil no registo" on public.user_profiles;
create policy "Utilizador autenticado cria o próprio perfil no registo"
  on public.user_profiles for insert
  with check (id = auth.uid() and role = 'dono');

create index if not exists idx_barbershops_status_plan
  on public.barbershops (status, plan_code, created_at desc);
