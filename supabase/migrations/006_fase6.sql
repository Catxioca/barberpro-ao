-- ============================================================================
-- BARBERPRO AO - Migração Fase 6 (Perfil, Horários, Dias e Preços por Barbearia)
-- Compatível com as Fases 1, 2, 3, 4 e 5 sem quebrar dados ou políticas existentes
-- ============================================================================

-- 1. Novas colunas de perfil personalizado em barbershops
alter table public.barbershops
  add column if not exists whatsapp text,
  add column if not exists neighborhood text not null default '',
  add column if not exists logo_url text,
  add column if not exists working_days smallint[] not null default '{0,1,2,3,4,5,6}';

update public.barbershops
set
  whatsapp = coalesce(whatsapp, phone),
  neighborhood = case when slug = 'elite-luanda' and neighborhood = '' then 'Talatona' else neighborhood end
where whatsapp is null or (slug = 'elite-luanda' and neighborhood = '');

-- 2. Permitir horários dinâmicos em appointments e barber_blocks (ex: 06:00 até 23:30)
alter table public.appointments
  drop constraint if exists appointments_appointment_time_check;

alter table public.appointments
  add constraint appointments_appointment_time_check
  check (appointment_time ~ '^([01][0-9]|2[0-3]):(00|30)$');

alter table public.barber_blocks
  drop constraint if exists barber_blocks_block_time_check;

alter table public.barber_blocks
  add constraint barber_blocks_block_time_check
  check (block_time ~ '^([01][0-9]|2[0-3]):(00|30)$');

-- 3. RLS: Dono pode editar as definições da SUA própria barbearia
drop policy if exists "Dono edita definições da própria barbearia" on public.barbershops;
create policy "Dono edita definições da própria barbearia"
  on public.barbershops for update
  using (
    public.bp_current_role() = 'dono'
    and id = public.bp_current_barbershop_id()
  )
  with check (
    public.bp_current_role() = 'dono'
    and id = public.bp_current_barbershop_id()
  );

-- 4. Garantir índice por barbershop_id em services e barbers para isolamento rápido
create index if not exists idx_services_barbershop_active
  on public.services (barbershop_id, active, sort_order);

create index if not exists idx_barbers_barbershop_active
  on public.barbers (barbershop_id, active, created_at);
