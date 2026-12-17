-- ============================================================================
-- BARBERPRO AO - Esquema Inicial (Fase 1: Marcação Pública)
-- Base de dados: Supabase (PostgreSQL)
-- Moeda: Kwanza Angolano (Kz) | Fuso horário de referência: Africa/Luanda
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Barbearias (Multi-tenant por slug: /barbearia/[nome])
create table if not exists public.barbershops (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text not null default 'Barbearia Premium em Angola',
  address text not null default 'Luanda, Angola',
  phone text not null default '+244 923 000 000',
  opening_hour smallint not null default 8 check (opening_hour >= 0 and opening_hour <= 23),
  closing_hour smallint not null default 20 check (closing_hour > opening_hour and closing_hour <= 24),
  slot_interval_minutes smallint not null default 30 check (slot_interval_minutes in (15, 30, 60)),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Serviços oferecidos por barbearia
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  barbershop_id uuid not null references public.barbershops(id) on delete cascade,
  name text not null,
  description text not null default '',
  price_kz integer not null check (price_kz >= 0),
  duration_minutes smallint not null default 30 check (duration_minutes > 0),
  sort_order smallint not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Barbeiros de cada barbearia
create table if not exists public.barbers (
  id uuid primary key default gen_random_uuid(),
  barbershop_id uuid not null references public.barbershops(id) on delete cascade,
  name text not null,
  specialty text not null default 'Corte Clássico & Degradê',
  experience_years smallint not null default 3,
  avatar_initials text not null default 'BP',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Marcações de clientes
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  barbershop_id uuid not null references public.barbershops(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete restrict,
  barber_id uuid not null references public.barbers(id) on delete restrict,
  customer_name text not null,
  customer_phone text not null,
  appointment_date date not null,
  appointment_time text not null check (appointment_time ~ '^(0[8-9]|1[0-9]):(00|30)$'),
  price_kz integer not null check (price_kz >= 0),
  status text not null default 'confirmada' check (status in ('confirmada', 'concluida', 'cancelada')),
  notes text,
  created_at timestamptz not null default now()
);

-- REGRA CRÍTICA: Impedir 2 marcações no mesmo horário para o mesmo barbeiro
create unique index if not exists idx_unique_active_barber_slot
  on public.appointments (barber_id, appointment_date, appointment_time)
  where status <> 'cancelada';

create index if not exists idx_appointments_lookup
  on public.appointments (barbershop_id, barber_id, appointment_date);

-- ============================================================================
-- Row Level Security (RLS) - Fase 1 (Acesso público seguro à marcação)
-- ============================================================================
alter table public.barbershops enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.appointments enable row level security;

create policy "Leitura pública de barbearias activas"
  on public.barbershops for select
  using (active = true);

create policy "Leitura pública de serviços activos"
  on public.services for select
  using (active = true);

create policy "Leitura pública de barbeiros activos"
  on public.barbers for select
  using (active = true);

create policy "Consulta de horários ocupados"
  on public.appointments for select
  using (true);

create policy "Criação pública de marcações"
  on public.appointments for insert
  with check (status = 'confirmada');

-- ============================================================================
-- Dados iniciais (Seed) para demonstração imediata: /barbearia/elite-luanda
-- ============================================================================
insert into public.barbershops (id, slug, name, tagline, address, phone, opening_hour, closing_hour, slot_interval_minutes)
values (
  '11111111-1111-4111-8111-111111111111',
  'elite-luanda',
  'Barbearia Elite Luanda',
  'Tradição, precisão e elegância masculina em Luanda',
  'Talatona, Via S8 — Luanda, Angola',
  '+244 923 456 789',
  8,
  20,
  30
)
on conflict (slug) do nothing;

insert into public.services (id, barbershop_id, name, description, price_kz, duration_minutes, sort_order)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111111', 'Corte Simples', 'Degradê, máquina ou tesoura com acabamento limpo à navalha.', 3000, 30, 1),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111111', 'Corte + Barba', 'Experiência completa com corte personalizado, alinhamento de barba e toalha quente.', 5000, 30, 2),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111111', 'Barba', 'Modelagem completa, contornos à navalha e óleo hidratante premium.', 2500, 30, 3),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111111', 'Pintura', 'Pigmentação natural, cobertura de fios brancos ou coloração estilizada.', 7000, 30, 4)
on conflict (id) do nothing;

insert into public.barbers (id, barbershop_id, name, specialty, experience_years, avatar_initials)
values
  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111111', 'Mestre Mateus', 'Degradê Navalhado & Corte Clássico', 8, 'MM'),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111111', 'Hélio Kiala', 'Barba Esculpida & Pigmentação', 6, 'HK'),
  ('33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111111', 'Edson Domingos', 'Fade Moderno & Freestyle', 5, 'ED')
on conflict (id) do nothing;
