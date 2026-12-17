-- ============================================================================
-- BARBERPRO AO - Migração Fase 2 (Dashboard do Dono, Gestão, Caixa e Agenda)
-- Compatível com a Fase 1 (001_initial_schema.sql) sem quebrar dados existentes
-- ============================================================================

-- 1. Novas colunas em barbers (telefone, foto e email do barbeiro)
alter table public.barbers
  add column if not exists phone text not null default '+244 923 000 000',
  add column if not exists photo_url text,
  add column if not exists email text;

update public.barbers
set
  phone = '+244 923 456 701',
  email = 'mateus@barberpro.ao'
where id = '33333333-3333-4333-8333-333333333301'
  and email is null;

update public.barbers
set
  phone = '+244 923 456 702',
  email = 'helio@barberpro.ao'
where id = '33333333-3333-4333-8333-333333333302'
  and email is null;

update public.barbers
set
  phone = '+244 923 456 703',
  email = 'edson@barberpro.ao'
where id = '33333333-3333-4333-8333-333333333303'
  and email is null;

-- 2. Expandir estados de appointments para incluir 'pendente' e data de conclusão
alter table public.appointments
  add column if not exists completed_at timestamptz;

alter table public.appointments
  drop constraint if exists appointments_status_check;

alter table public.appointments
  add constraint appointments_status_check
  check (status in ('pendente', 'confirmada', 'concluida', 'cancelada'));

-- 3. Perfis de utilizadores autenticados (Supabase Auth -> DONO ou BARBEIRO)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  barbershop_id uuid not null references public.barbershops(id) on delete cascade,
  role text not null check (role in ('dono', 'barbeiro')),
  barber_id uuid references public.barbers(id) on delete set null,
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_user_profiles_barbershop
  on public.user_profiles (barbershop_id, role);

-- 4. Registo automático de caixa (lançado ao marcar marcação como 'concluida')
create table if not exists public.cash_entries (
  id uuid primary key default gen_random_uuid(),
  barbershop_id uuid not null references public.barbershops(id) on delete cascade,
  appointment_id uuid unique references public.appointments(id) on delete set null,
  barber_id uuid references public.barbers(id) on delete set null,
  description text not null,
  amount_kz integer not null check (amount_kz >= 0),
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_cash_entries_shop_date
  on public.cash_entries (barbershop_id, entry_date);

create index if not exists idx_cash_entries_barber_date
  on public.cash_entries (barber_id, entry_date);

-- 5. Bloqueios de horário do barbeiro (Almoço / Folga) -> aparece Ocupado na página pública
create table if not exists public.barber_blocks (
  id uuid primary key default gen_random_uuid(),
  barbershop_id uuid not null references public.barbershops(id) on delete cascade,
  barber_id uuid not null references public.barbers(id) on delete cascade,
  block_date date not null,
  block_time text not null check (block_time ~ '^(0[8-9]|1[0-9]):(00|30)$'),
  reason text not null check (reason in ('almoco', 'folga')),
  notes text,
  created_at timestamptz not null default now(),
  constraint uq_barber_block_slot unique (barber_id, block_date, block_time)
);

create index if not exists idx_barber_blocks_lookup
  on public.barber_blocks (barber_id, block_date);

-- 6. Trigger: quando marcação passa para 'concluida', entra automaticamente no caixa do dia
create or replace function public.fn_register_cash_on_appointment_complete()
returns trigger
language plpgsql
security definer
as $$
declare
  v_service_name text;
begin
  if new.status = 'concluida' and (old.status is distinct from 'concluida') then
    new.completed_at := coalesce(new.completed_at, now());

    select name into v_service_name
    from public.services
    where id = new.service_id;

    insert into public.cash_entries (
      barbershop_id,
      appointment_id,
      barber_id,
      description,
      amount_kz,
      entry_date
    )
    values (
      new.barbershop_id,
      new.id,
      new.barber_id,
      coalesce(v_service_name, 'Serviço') || ' — ' || new.customer_name,
      new.price_kz,
      new.appointment_date
    )
    on conflict (appointment_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_appointments_complete_cash on public.appointments;

create trigger trg_appointments_complete_cash
  before update on public.appointments
  for each row
  execute function public.fn_register_cash_on_appointment_complete();

-- 7. Funções auxiliares de permissão para Row Level Security (RLS)
create or replace function public.bp_current_role()
returns text
language sql
stable
security definer
as $$
  select role from public.user_profiles where id = auth.uid() limit 1;
$$;

create or replace function public.bp_current_barbershop_id()
returns uuid
language sql
stable
security definer
as $$
  select barbershop_id from public.user_profiles where id = auth.uid() limit 1;
$$;

create or replace function public.bp_current_barber_id()
returns uuid
language sql
stable
security definer
as $$
  select barber_id from public.user_profiles where id = auth.uid() limit 1;
$$;

-- 8. Políticas RLS actualizadas (mantendo acesso público da Fase 1 intacto)
alter table public.user_profiles enable row level security;
alter table public.cash_entries enable row level security;
alter table public.barber_blocks enable row level security;

-- Atualizar política pública de inserção de marcações para aceitar 'pendente' ou 'confirmada'
drop policy if exists "Criação pública de marcações" on public.appointments;
create policy "Criação pública de marcações"
  on public.appointments for insert
  with check (status in ('pendente', 'confirmada'));

-- Utilizador lê o próprio perfil
drop policy if exists "Utilizador lê o próprio perfil" on public.user_profiles;
create policy "Utilizador lê o próprio perfil"
  on public.user_profiles for select
  using (id = auth.uid());

-- Dono gere barbeiros (leitura inclui inactivos, inserção, edição)
drop policy if exists "Dono gere todos os barbeiros da barbearia" on public.barbers;
create policy "Dono gere todos os barbeiros da barbearia"
  on public.barbers for all
  using (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  )
  with check (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  );

-- Dono gere serviços da sua barbearia
drop policy if exists "Dono gere serviços da barbearia" on public.services;
create policy "Dono gere serviços da barbearia"
  on public.services for all
  using (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  )
  with check (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  );

-- Dono e Barbeiro actualizam marcações (Dono: todas da barbearia; Barbeiro: só as suas)
drop policy if exists "Dono actualiza marcações da barbearia" on public.appointments;
create policy "Dono actualiza marcações da barbearia"
  on public.appointments for update
  using (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  )
  with check (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  );

drop policy if exists "Barbeiro actualiza as próprias marcações" on public.appointments;
create policy "Barbeiro actualiza as próprias marcações"
  on public.appointments for update
  using (
    public.bp_current_role() = 'barbeiro'
    and barber_id = public.bp_current_barber_id()
  )
  with check (
    public.bp_current_role() = 'barbeiro'
    and barber_id = public.bp_current_barber_id()
  );

-- Caixa: Dono vê/insere toda a barbearia; Barbeiro vê/insere só os seus lançamentos
drop policy if exists "Dono acede ao caixa da barbearia" on public.cash_entries;
create policy "Dono acede ao caixa da barbearia"
  on public.cash_entries for all
  using (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  )
  with check (
    public.bp_current_role() = 'dono'
    and barbershop_id = public.bp_current_barbershop_id()
  );

drop policy if exists "Barbeiro acede ao próprio caixa" on public.cash_entries;
create policy "Barbeiro acede ao próprio caixa"
  on public.cash_entries for select
  using (
    public.bp_current_role() = 'barbeiro'
    and barber_id = public.bp_current_barber_id()
  );

-- Bloqueios de horário: leitura pública (para marcar como Ocupado em /barbearia/[nome])
drop policy if exists "Leitura pública de bloqueios de horário" on public.barber_blocks;
create policy "Leitura pública de bloqueios de horário"
  on public.barber_blocks for select
  using (true);

-- Barbeiro gere os próprios bloqueios; Dono pode gerir os bloqueios da barbearia
drop policy if exists "Barbeiro gere próprios bloqueios" on public.barber_blocks;
create policy "Barbeiro gere próprios bloqueios"
  on public.barber_blocks for all
  using (
    (public.bp_current_role() = 'barbeiro' and barber_id = public.bp_current_barber_id())
    or (public.bp_current_role() = 'dono' and barbershop_id = public.bp_current_barbershop_id())
  )
  with check (
    (public.bp_current_role() = 'barbeiro' and barber_id = public.bp_current_barber_id())
    or (public.bp_current_role() = 'dono' and barbershop_id = public.bp_current_barbershop_id())
  );
