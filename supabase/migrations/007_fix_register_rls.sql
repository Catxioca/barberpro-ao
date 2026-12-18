-- ============================================================================
-- BARBERPRO AO - Migração 007 (Correcção RLS do Registo + Verificação 001–006)
-- Script 100% idempotente: pode ser executado a qualquer momento no SQL Editor
-- do Supabase para garantir que todas as colunas e políticas de /api/register
-- estão correctas e sem bloqueios RLS.
-- ============================================================================

-- 1. Garantir tabela subscription_plans e os 3 planos (Fase 5)
create table if not exists public.subscription_plans (
  code text primary key check (code in ('basico', 'pro', 'premium')),
  name text not null,
  price_kz integer not null check (price_kz >= 0),
  max_barbers integer,
  is_popular boolean not null default false,
  features jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

insert into public.subscription_plans (code, name, price_kz, max_barbers, is_popular, features)
values
  ('basico', 'Plano Básico', 15000, 3, false, '["1 barbearia", "Até 3 barbeiros", "Marcações ilimitadas", "Dashboard básico"]'::jsonb),
  ('pro', 'Plano PRO', 30000, 10, true, '["Tudo do Plano Básico", "Até 10 barbeiros", "Relatórios completos", "Fecho de Caixa", "Lembretes WhatsApp"]'::jsonb),
  ('premium', 'Plano Premium', 50000, null, false, '["Tudo do Plano PRO", "Barbeiros ilimitados", "Pagamento online Multicaixa Express", "Suporte prioritário"]'::jsonb)
on conflict (code) do nothing;

-- 2. Garantir todas as colunas das Fases 5 e 6 em barbershops
alter table public.barbershops
  add column if not exists owner_name text not null default 'Administrador',
  add column if not exists owner_email text,
  add column if not exists city text not null default 'Luanda',
  add column if not exists neighborhood text not null default '',
  add column if not exists whatsapp text,
  add column if not exists logo_url text,
  add column if not exists working_days smallint[] not null default '{0,1,2,3,4,5,6}',
  add column if not exists plan_code text not null default 'basico' references public.subscription_plans(code),
  add column if not exists status text not null default 'ativa';

-- 3. Garantir colunas das Fases 2, 3 e 4 em barbers e appointments
alter table public.barbers
  add column if not exists phone text not null default '+244 923 000 000',
  add column if not exists photo_url text,
  add column if not exists email text;

alter table public.appointments
  add column if not exists completed_at timestamptz,
  add column if not exists payment_method text,
  add column if not exists payment_status text not null default 'pago_no_local',
  add column if not exists payment_channel text not null default 'local',
  add column if not exists payment_reference text;

-- 4. Políticas RLS corrigidas para permitir onboarding completo de novas barbearias
alter table public.barbershops enable row level security;
alter table public.user_profiles enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;

-- Barbershops: leitura pública + criação por utilizador autenticado + edição pelo Dono
drop policy if exists "Leitura pública de barbearias activas" on public.barbershops;
drop policy if exists "Leitura pública de barbearias" on public.barbershops;
create policy "Leitura pública de barbearias"
  on public.barbershops for select
  using (active = true);

drop policy if exists "Utilizador autenticado cria barbearia no registo" on public.barbershops;
create policy "Utilizador autenticado cria barbearia no registo"
  on public.barbershops for insert
  to authenticated
  with check (auth.uid() is not null);

drop policy if exists "Dono edita definições da própria barbearia" on public.barbershops;
create policy "Dono edita definições da própria barbearia"
  on public.barbershops for update
  to authenticated
  using (
    public.bp_current_role() = 'dono'
    and id = public.bp_current_barbershop_id()
  )
  with check (
    public.bp_current_role() = 'dono'
    and id = public.bp_current_barbershop_id()
  );

-- user_profiles: o próprio utilizador pode criar e ler o seu perfil de Dono no registo
drop policy if exists "Utilizador lê o próprio perfil" on public.user_profiles;
create policy "Utilizador lê o próprio perfil"
  on public.user_profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "Utilizador autenticado cria o próprio perfil no registo" on public.user_profiles;
create policy "Utilizador autenticado cria o próprio perfil no registo"
  on public.user_profiles for insert
  to authenticated
  with check (id = auth.uid() and role = 'dono');

-- services: leitura pública de activos + gestão completa (incluindo inactivos) pelo Dono
drop policy if exists "Dono gere serviços da barbearia" on public.services;
create policy "Dono gere serviços da barbearia"
  on public.services for all
  to authenticated
  using (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  )
  with check (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  );

-- barbers: leitura pública de activos + gestão completa pelo Dono
drop policy if exists "Dono gere todos os barbeiros da barbearia" on public.barbers;
create policy "Dono gere todos os barbeiros da barbearia"
  on public.barbers for all
  to authenticated
  using (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  )
  with check (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  );

-- 5. Recarregar schema cache do PostgREST após alterações de colunas/políticas
notify pgrst, 'reload schema';
