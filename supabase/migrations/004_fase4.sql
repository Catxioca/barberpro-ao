-- ============================================================================
-- BARBERPRO AO - Migração Fase 4 (Pagamento Online Multicaixa Express + Lembretes)
-- Compatível com as Fases 1, 2 e 3 sem quebrar dados ou políticas existentes
-- ============================================================================

-- 1. Campos de estado e canal de pagamento em appointments
alter table public.appointments
  add column if not exists payment_status text not null default 'pago_no_local',
  add column if not exists payment_channel text not null default 'local',
  add column if not exists payment_reference text;

alter table public.appointments
  drop constraint if exists appointments_payment_status_check;

alter table public.appointments
  add constraint appointments_payment_status_check
  check (payment_status in ('pendente', 'pago', 'pago_no_local'));

alter table public.appointments
  drop constraint if exists appointments_payment_channel_check;

alter table public.appointments
  add constraint appointments_payment_channel_check
  check (payment_channel in ('online', 'local'));

-- 2. Campo de canal de pagamento (Online vs No Local) nos lançamentos de caixa
alter table public.cash_entries
  add column if not exists payment_channel text not null default 'local';

alter table public.cash_entries
  drop constraint if exists cash_entries_payment_channel_check;

alter table public.cash_entries
  add constraint cash_entries_payment_channel_check
  check (payment_channel in ('online', 'local'));

-- 3. Trigger actualizado: regista automaticamente no caixa quando uma marcação é concluída
--    OU quando é criada já paga online (Multicaixa Express), evitando dupla contagem.
create or replace function public.fn_register_cash_on_appointment_complete()
returns trigger
language plpgsql
security definer
as $$
declare
  v_service_name text;
  v_payment_method text;
  v_payment_channel text;
begin
  v_payment_channel := coalesce(new.payment_channel, 'local');

  -- Caso 1: Marcação concluída (atendimento finalizado)
  if new.status = 'concluida' and (old.status is distinct from 'concluida') then
    new.completed_at := coalesce(new.completed_at, now());
    v_payment_method := coalesce(new.payment_method, 'dinheiro');
    new.payment_method := v_payment_method;
    if new.payment_status = 'pendente' then
      new.payment_status := case when v_payment_channel = 'online' then 'pago' else 'pago_no_local' end;
    end if;

    select name into v_service_name
    from public.services
    where id = new.service_id;

    insert into public.cash_entries (
      barbershop_id,
      appointment_id,
      barber_id,
      description,
      amount_kz,
      payment_method,
      payment_channel,
      entry_date
    )
    values (
      new.barbershop_id,
      new.id,
      new.barber_id,
      coalesce(v_service_name, 'Serviço') || ' — ' || new.customer_name,
      new.price_kz,
      v_payment_method,
      v_payment_channel,
      new.appointment_date
    )
    on conflict (appointment_id) do update
      set payment_method = excluded.payment_method,
          payment_channel = excluded.payment_channel;
  end if;

  return new;
end;
$$;

-- Trigger de inserção para pagamentos online aprovados no momento da marcação
create or replace function public.fn_register_cash_on_online_payment()
returns trigger
language plpgsql
security definer
as $$
declare
  v_service_name text;
begin
  if new.payment_status = 'pago' and new.payment_channel = 'online' then
    select name into v_service_name
    from public.services
    where id = new.service_id;

    insert into public.cash_entries (
      barbershop_id,
      appointment_id,
      barber_id,
      description,
      amount_kz,
      payment_method,
      payment_channel,
      entry_date
    )
    values (
      new.barbershop_id,
      new.id,
      new.barber_id,
      coalesce(v_service_name, 'Serviço') || ' — ' || new.customer_name,
      new.price_kz,
      coalesce(new.payment_method, 'multicaixa_express'),
      'online',
      new.appointment_date
    )
    on conflict (appointment_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_appointments_online_cash on public.appointments;

create trigger trg_appointments_online_cash
  after insert on public.appointments
  for each row
  execute function public.fn_register_cash_on_online_payment();

-- 4. Índice para listagem rápida dos lembretes de amanhã
create index if not exists idx_appointments_reminders
  on public.appointments (barbershop_id, appointment_date, appointment_time)
  where status <> 'cancelada';
