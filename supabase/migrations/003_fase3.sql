-- ============================================================================
-- BARBERPRO AO - Migração Fase 3 (Caixa por Forma de Pagamento, Clientes e Relatórios)
-- Compatível com as Fases 1 e 2 sem quebrar dados ou políticas existentes
-- ============================================================================

-- 1. Forma de pagamento nas marcações (Dinheiro, Multicaixa Express, TPA)
alter table public.appointments
  add column if not exists payment_method text;

alter table public.appointments
  drop constraint if exists appointments_payment_method_check;

alter table public.appointments
  add constraint appointments_payment_method_check
  check (
    payment_method is null
    or payment_method in ('dinheiro', 'multicaixa_express', 'tpa')
  );

-- 2. Forma de pagamento nos lançamentos de caixa
alter table public.cash_entries
  add column if not exists payment_method text not null default 'dinheiro';

alter table public.cash_entries
  drop constraint if exists cash_entries_payment_method_check;

alter table public.cash_entries
  add constraint cash_entries_payment_method_check
  check (payment_method in ('dinheiro', 'multicaixa_express', 'tpa'));

-- 3. Actualizar trigger de conclusão de marcação para gravar a forma de pagamento no caixa
create or replace function public.fn_register_cash_on_appointment_complete()
returns trigger
language plpgsql
security definer
as $$
declare
  v_service_name text;
  v_payment_method text;
begin
  if new.status = 'concluida' and (old.status is distinct from 'concluida') then
    new.completed_at := coalesce(new.completed_at, now());
    v_payment_method := coalesce(new.payment_method, 'dinheiro');
    new.payment_method := v_payment_method;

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
      entry_date
    )
    values (
      new.barbershop_id,
      new.id,
      new.barber_id,
      coalesce(v_service_name, 'Serviço') || ' — ' || new.customer_name,
      new.price_kz,
      v_payment_method,
      new.appointment_date
    )
    on conflict (appointment_id) do update
      set payment_method = excluded.payment_method;
  end if;

  return new;
end;
$$;

-- 4. Índices de performance para Clientes, Fecho de Caixa e Relatórios
create index if not exists idx_appointments_shop_customer_date
  on public.appointments (barbershop_id, customer_phone, appointment_date desc);

create index if not exists idx_appointments_shop_date_status
  on public.appointments (barbershop_id, appointment_date, status);

create index if not exists idx_cash_entries_shop_date_method
  on public.cash_entries (barbershop_id, entry_date, payment_method);
