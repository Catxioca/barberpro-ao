import {
  buildClientsFromAppointments,
  normalizePaymentMethod,
} from './analytics-repository';
import { BookingError } from './booking-repository';
import {
  readDemoSnapshot,
  type DemoBarbershopConfig,
  type DemoBarberRecord,
  type DemoStoreSnapshot,
} from './demo-state';
import {
  getLuandaNow,
  isValidAngolaPhone,
  isValidIsoDate,
  isValidTimeSlot,
  normalizeAngolaPhone,
  normalizeWorkingDays,
} from './format';
import { getPlanByCode } from './plans';
import { getBarbershopPlatformInfo } from './platform-repository';
import { getAuthenticatedSupabaseClient } from './supabase';
import type {
  AppointmentRecord,
  AppointmentStatus,
  BarberService,
  PaymentMethod,
} from '@/types/booking';
import type {
  AuthSession,
  BarberAgendaData,
  BarberBlock,
  BarberWithRevenue,
  BlockReason,
  DashboardData,
} from '@/types/management';

function getMonthPrefix(isoDate: string): string {
  return isoDate.slice(0, 7); // YYYY-MM
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export async function getOwnerDashboardData(
  session: AuthSession,
  dateInput?: string,
  barberFilter?: string,
  statusFilter?: string
): Promise<DashboardData> {
  const today = getLuandaNow().date;
  const targetDate = dateInput && isValidIsoDate(dateInput) ? dateInput : today;

  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const [
      { data: apptsRows },
      { data: allCustomerRows },
      { data: cashRows },
      { data: barbersRows },
      { data: servicesRows },
    ] = await Promise.all([
      supabase
        .from('appointments')
        .select('*')
        .eq('barbershop_id', session.barbershopId)
        .eq('appointment_date', targetDate)
        .order('appointment_time', { ascending: true }),
      supabase
        .from('appointments')
        .select('customer_name, customer_phone, appointment_date, appointment_time, status, price_kz, id, reference_code, service_id, barber_id, created_at')
        .eq('barbershop_id', session.barbershopId),
      supabase
        .from('cash_entries')
        .select('amount_kz, appointment_id')
        .eq('barbershop_id', session.barbershopId)
        .eq('entry_date', targetDate),
      supabase
        .from('barbers')
        .select('*')
        .eq('barbershop_id', session.barbershopId)
        .order('created_at', { ascending: true }),
      supabase
        .from('services')
        .select('id, name')
        .eq('barbershop_id', session.barbershopId),
    ]);

    const barberMap = new Map<string, string>();
    const barbers = (barbersRows ?? []).map((row) => {
      barberMap.set(row.id, row.name);
      return {
        id: row.id,
        barbershopId: row.barbershop_id,
        name: row.name,
        specialty: row.specialty ?? '',
        experienceYears: row.experience_years ?? 3,
        avatarInitials: row.avatar_initials ?? computeInitials(row.name),
        phone: row.phone ?? '+244 923 000 000',
        photoUrl: row.photo_url ?? null,
        active: row.active ?? true,
      };
    });

    const serviceMap = new Map<string, string>();
    (servicesRows ?? []).forEach((s) => serviceMap.set(s.id, s.name));

    const allDayAppointments: AppointmentRecord[] = (apptsRows ?? []).map((row) => ({
      id: row.id,
      referenceCode: row.reference_code,
      barbershopSlug: session.barbershopSlug,
      barbershopName: session.barbershopName,
      serviceId: row.service_id,
      serviceName: serviceMap.get(row.service_id) ?? 'Serviço',
      priceKz: row.price_kz,
      barberId: row.barber_id,
      barberName: barberMap.get(row.barber_id) ?? 'Barbeiro',
      date: row.appointment_date,
      time: row.appointment_time,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      status: row.status as AppointmentStatus,
      paymentMethod: row.payment_method ? normalizePaymentMethod(row.payment_method) : null,
      paymentStatus:
        row.payment_status === 'pago' || row.payment_status === 'pendente'
          ? row.payment_status
          : 'pago_no_local',
      paymentChannel: row.payment_channel === 'online' ? 'online' : 'local',
      paymentReference: row.payment_reference ?? null,
      notes: row.notes ?? undefined,
      createdAt: row.created_at,
      completedAt: row.completed_at ?? null,
      mode: 'supabase',
    }));

    const cashFromEntries = (cashRows ?? []).reduce((sum, row) => sum + (row.amount_kz ?? 0), 0);
    const completedRevenueFallback = allDayAppointments
      .filter((a) => a.status === 'concluida')
      .reduce((sum, a) => sum + a.priceKz, 0);

    const revenueTodayKz = cashRows && cashRows.length > 0 ? cashFromEntries : completedRevenueFallback;
    const cutsToday = allDayAppointments.filter((a) => a.status === 'concluida').length;
    const pendingCount = allDayAppointments.filter(
      (a) => a.status === 'pendente' || a.status === 'confirmada'
    ).length;

    const allHistoricalAppointments: AppointmentRecord[] = (allCustomerRows ?? []).map((row) => ({
      id: row.id,
      referenceCode: row.reference_code,
      barbershopSlug: session.barbershopSlug,
      barbershopName: session.barbershopName,
      serviceId: row.service_id,
      serviceName: serviceMap.get(row.service_id) ?? 'Serviço',
      priceKz: row.price_kz ?? 0,
      barberId: row.barber_id,
      barberName: barberMap.get(row.barber_id) ?? 'Barbeiro',
      date: row.appointment_date,
      time: row.appointment_time,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      status: row.status as AppointmentStatus,
      paymentStatus: 'pago_no_local',
      paymentChannel: 'local',
      createdAt: row.created_at,
      mode: 'supabase',
    }));

    const clientsSummary = buildClientsFromAppointments(allHistoricalAppointments, today);
    const inactiveClientsCount = clientsSummary.filter((c) => c.isInactive).length;

    const filteredAppointments = allDayAppointments.filter((item) => {
      if (barberFilter && barberFilter !== 'todos' && item.barberId !== barberFilter) return false;
      if (statusFilter && statusFilter !== 'todos' && item.status !== statusFilter) return false;
      return true;
    });

    return {
      date: targetDate,
      metrics: {
        revenueTodayKz,
        cutsToday,
        totalAppointmentsToday: allDayAppointments.filter((a) => a.status !== 'cancelada').length,
        pendingCount,
        totalClients: clientsSummary.length,
        inactiveClientsCount,
      },
      appointments: filteredAppointments,
      barbers,
      mode: 'supabase',
    };
  }

  // Modo demonstração
  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const dayAppointments = snapshot.appointments
    .filter((a) => a.date === targetDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const revenueTodayKz = snapshot.cashEntries
    .filter((entry) => entry.entryDate === targetDate)
    .reduce((sum, entry) => sum + entry.amountKz, 0);

  const cutsToday = dayAppointments.filter((a) => a.status === 'concluida').length;
  const pendingCount = dayAppointments.filter(
    (a) => a.status === 'pendente' || a.status === 'confirmada'
  ).length;

  const clientsSummary = buildClientsFromAppointments(snapshot.appointments, today);
  const inactiveClientsCount = clientsSummary.filter((c) => c.isInactive).length;

  const filteredAppointments = dayAppointments.filter((item) => {
    if (barberFilter && barberFilter !== 'todos' && item.barberId !== barberFilter) return false;
    if (statusFilter && statusFilter !== 'todos' && item.status !== statusFilter) return false;
    return true;
  });

  return {
    date: targetDate,
    metrics: {
      revenueTodayKz,
      cutsToday,
      totalAppointmentsToday: dayAppointments.filter((a) => a.status !== 'cancelada').length,
      pendingCount,
      totalClients: clientsSummary.length,
      inactiveClientsCount,
    },
    appointments: filteredAppointments,
    barbers: snapshot.barbers,
    mode: 'demo',
  };
}

export async function updateAppointmentStatus(
  session: AuthSession,
  appointmentId: string,
  nextStatus: AppointmentStatus,
  paymentMethodInput?: PaymentMethod
): Promise<{
  appointment: AppointmentRecord;
  cashAddedKz: number;
  demoPartial?: Partial<DemoStoreSnapshot>;
}> {
  if (!['pendente', 'confirmada', 'concluida', 'cancelada'].includes(nextStatus)) {
    throw new BookingError('Estado de marcação inválido.', 400, 'INVALID_STATUS');
  }

  if (
    paymentMethodInput !== undefined &&
    !['dinheiro', 'multicaixa_express', 'tpa'].includes(paymentMethodInput)
  ) {
    throw new BookingError(
      'Forma de pagamento inválida. Escolha Dinheiro, Multicaixa Express ou TPA.',
      400,
      'INVALID_PAYMENT_METHOD'
    );
  }

  const chosenPaymentMethod: PaymentMethod | undefined =
    nextStatus === 'concluida'
      ? normalizePaymentMethod(paymentMethodInput)
      : undefined;

  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const { data: existing, error: fetchError } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', appointmentId)
      .eq('barbershop_id', session.barbershopId)
      .maybeSingle();

    if (fetchError || !existing) {
      throw new BookingError('Marcação não encontrada.', 404, 'APPOINTMENT_NOT_FOUND');
    }

    if (session.role === 'barbeiro' && existing.barber_id !== session.barberId) {
      throw new BookingError('Sem permissão para alterar marcações de outro barbeiro.', 403, 'FORBIDDEN');
    }

    const updatePayload: Record<string, unknown> = { status: nextStatus };
    if (nextStatus === 'concluida') {
      updatePayload.completed_at = new Date().toISOString();
      updatePayload.payment_method = chosenPaymentMethod;
    }

    let updateResult = await supabase
      .from('appointments')
      .update(updatePayload)
      .eq('id', appointmentId)
      .select('*')
      .single();

    // Compatibilidade se 003_fase3.sql ainda não foi executada no Supabase
    if (updateResult.error && updateResult.error.code === '42703') {
      delete updatePayload.payment_method;
      updateResult = await supabase
        .from('appointments')
        .update(updatePayload)
        .eq('id', appointmentId)
        .select('*')
        .single();
    }

    const { data: updated, error: updateError } = updateResult;
    if (updateError || !updated) {
      throw new BookingError('Não foi possível actualizar o estado da marcação.', 500, 'DB_UPDATE_ERROR');
    }

    let cashAddedKz = 0;
    if (nextStatus === 'concluida' && existing.status !== 'concluida') {
      cashAddedKz = updated.price_kz;
      const cashInsert = await supabase.from('cash_entries').upsert(
        {
          barbershop_id: session.barbershopId,
          appointment_id: updated.id,
          barber_id: updated.barber_id,
          description: `Atendimento concluído — ${updated.customer_name}`,
          amount_kz: updated.price_kz,
          payment_method: chosenPaymentMethod,
          entry_date: updated.appointment_date,
        },
        { onConflict: 'appointment_id', ignoreDuplicates: true }
      );

      if (cashInsert.error && cashInsert.error.code === '42703') {
        await supabase.from('cash_entries').upsert(
          {
            barbershop_id: session.barbershopId,
            appointment_id: updated.id,
            barber_id: updated.barber_id,
            description: `Atendimento concluído — ${updated.customer_name}`,
            amount_kz: updated.price_kz,
            entry_date: updated.appointment_date,
          },
          { onConflict: 'appointment_id', ignoreDuplicates: true }
        );
      }
    }

    return {
      appointment: {
        id: updated.id,
        referenceCode: updated.reference_code,
        barbershopSlug: session.barbershopSlug,
        barbershopName: session.barbershopName,
        serviceId: updated.service_id,
        serviceName: 'Serviço',
        priceKz: updated.price_kz,
        barberId: updated.barber_id,
        barberName: session.barberName ?? 'Barbeiro',
        date: updated.appointment_date,
        time: updated.appointment_time,
        customerName: updated.customer_name,
        customerPhone: updated.customer_phone,
        status: updated.status as AppointmentStatus,
        paymentMethod: updated.payment_method
          ? normalizePaymentMethod(updated.payment_method)
          : chosenPaymentMethod ?? null,
        paymentStatus:
          updated.payment_status === 'pago' || updated.payment_status === 'pendente'
            ? updated.payment_status
            : 'pago_no_local',
        paymentChannel: updated.payment_channel === 'online' ? 'online' : 'local',
        paymentReference: updated.payment_reference ?? null,
        notes: updated.notes ?? undefined,
        createdAt: updated.created_at,
        completedAt: updated.completed_at ?? null,
        mode: 'supabase',
      },
      cashAddedKz,
    };
  }

  // Modo demonstração
  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const index = snapshot.appointments.findIndex((a) => a.id === appointmentId);
  if (index === -1) {
    throw new BookingError('Marcação não encontrada.', 404, 'APPOINTMENT_NOT_FOUND');
  }

  const existing = snapshot.appointments[index];
  if (session.role === 'barbeiro' && existing.barberId !== session.barberId) {
    throw new BookingError('Sem permissão para alterar marcações de outro barbeiro.', 403, 'FORBIDDEN');
  }

  const wasCompleted = existing.status === 'concluida';
  const updated: AppointmentRecord = {
    ...existing,
    status: nextStatus,
    paymentMethod:
      nextStatus === 'concluida'
        ? chosenPaymentMethod ?? existing.paymentMethod ?? 'dinheiro'
        : existing.paymentMethod ?? null,
    completedAt: nextStatus === 'concluida' ? new Date().toISOString() : existing.completedAt,
  };

  const nextAppointments = [...snapshot.appointments];
  nextAppointments[index] = updated;

  const cashAddedKz = nextStatus === 'concluida' && !wasCompleted ? updated.priceKz : 0;

  return {
    appointment: updated,
    cashAddedKz,
    demoPartial: {
      appointments: nextAppointments,
    },
  };
}

export async function listBarbersWithRevenue(session: AuthSession): Promise<BarberWithRevenue[]> {
  const today = getLuandaNow().date;
  const monthPrefix = getMonthPrefix(today);
  const monthStart = `${monthPrefix}-01`;

  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const [{ data: barbersRows }, { data: cashRows }] = await Promise.all([
      supabase
        .from('barbers')
        .select('*')
        .eq('barbershop_id', session.barbershopId)
        .order('created_at', { ascending: true }),
      supabase
        .from('cash_entries')
        .select('barber_id, amount_kz, entry_date')
        .eq('barbershop_id', session.barbershopId)
        .gte('entry_date', monthStart),
    ]);

    return (barbersRows ?? []).map((row) => {
      const barberEntries = (cashRows ?? []).filter((c) => c.barber_id === row.id);
      const todayEntries = barberEntries.filter((c) => c.entry_date === today);

      return {
        id: row.id,
        barbershopId: row.barbershop_id,
        name: row.name,
        specialty: row.specialty ?? 'Corte Clássico & Degradê',
        experienceYears: row.experience_years ?? 3,
        avatarInitials: row.avatar_initials ?? computeInitials(row.name),
        phone: row.phone ?? '+244 923 000 000',
        photoUrl: row.photo_url ?? null,
        email: row.email ?? null,
        active: row.active ?? true,
        revenueTodayKz: todayEntries.reduce((sum, e) => sum + (e.amount_kz ?? 0), 0),
        revenueMonthKz: barberEntries.reduce((sum, e) => sum + (e.amount_kz ?? 0), 0),
        cutsToday: todayEntries.length,
        cutsMonth: barberEntries.length,
      };
    });
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  return snapshot.barbers.map((barber) => {
    const monthEntries = snapshot.cashEntries.filter(
      (entry) => entry.barberId === barber.id && entry.entryDate.startsWith(monthPrefix)
    );
    const todayEntries = monthEntries.filter((entry) => entry.entryDate === today);

    return {
      ...barber,
      revenueTodayKz: todayEntries.reduce((sum, e) => sum + e.amountKz, 0),
      revenueMonthKz: monthEntries.reduce((sum, e) => sum + e.amountKz, 0),
      cutsToday: todayEntries.length,
      cutsMonth: monthEntries.length,
    };
  });
}

export interface BarberUpsertInput {
  name: string;
  phone: string;
  specialty: string;
  photoUrl?: string | null;
  experienceYears?: number;
  active?: boolean;
}

export async function createBarber(
  session: AuthSession,
  input: BarberUpsertInput
): Promise<{ barber: DemoBarberRecord; demoPartial?: Partial<DemoStoreSnapshot> }> {
  const name = input.name?.trim() ?? '';
  const specialty = input.specialty?.trim() || 'Corte Clássico & Degradê';
  const phone = normalizeAngolaPhone(input.phone?.trim() || '+244 923 000 000');
  const photoUrl = input.photoUrl?.trim() || null;
  const experienceYears = Math.max(1, Math.min(40, Number(input.experienceYears) || 3));

  if (name.length < 2) {
    throw new BookingError('Indique o nome do barbeiro.', 400, 'INVALID_BARBER_NAME');
  }

  // Verificar limite de barbeiros conforme plano actual da barbearia
  const platformInfo = await getBarbershopPlatformInfo(session.barbershopSlug);
  const currentPlan = getPlanByCode(platformInfo.planCode);
  if (currentPlan.maxBarbers !== null) {
    const existingBarbers = await listBarbersWithRevenue(session);
    const activeCount = existingBarbers.filter((b) => b.active).length;
    if (activeCount >= currentPlan.maxBarbers) {
      const upgradeMessage =
        currentPlan.code === 'basico'
          ? 'Faz upgrade para o Plano PRO para adicionar mais barbeiros'
          : 'Faz upgrade para o Plano Premium para adicionar barbeiros ilimitados';
      throw new BookingError(upgradeMessage, 403, 'PLAN_LIMIT_REACHED');
    }
  }

  const avatarInitials = computeInitials(name);
  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const { data, error } = await supabase
      .from('barbers')
      .insert({
        barbershop_id: session.barbershopId,
        name,
        phone,
        specialty,
        photo_url: photoUrl,
        experience_years: experienceYears,
        avatar_initials: avatarInitials,
        active: true,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new BookingError('Erro ao adicionar barbeiro na base de dados.', 500, 'DB_ERROR');
    }

    return {
      barber: {
        id: data.id,
        barbershopId: data.barbershop_id,
        name: data.name,
        phone: data.phone ?? phone,
        specialty: data.specialty ?? specialty,
        photoUrl: data.photo_url ?? null,
        experienceYears: data.experience_years ?? experienceYears,
        avatarInitials: data.avatar_initials ?? avatarInitials,
        active: data.active ?? true,
      },
    };
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const newBarber: DemoBarberRecord = {
    id: crypto.randomUUID(),
    barbershopId: session.barbershopId,
    name,
    phone,
    specialty,
    photoUrl,
    experienceYears,
    avatarInitials,
    active: true,
  };

  return {
    barber: newBarber,
    demoPartial: {
      barbers: [...snapshot.barbers, newBarber],
    },
  };
}

export async function updateBarber(
  session: AuthSession,
  barberId: string,
  input: Partial<BarberUpsertInput>
): Promise<{ barber: DemoBarberRecord; demoPartial?: Partial<DemoStoreSnapshot> }> {
  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) {
      const trimmed = input.name.trim();
      if (trimmed.length < 2) {
        throw new BookingError('Nome do barbeiro inválido.', 400, 'INVALID_BARBER_NAME');
      }
      patch.name = trimmed;
      patch.avatar_initials = computeInitials(trimmed);
    }
    if (input.phone !== undefined) patch.phone = normalizeAngolaPhone(input.phone);
    if (input.specialty !== undefined) patch.specialty = input.specialty.trim();
    if (input.photoUrl !== undefined) patch.photo_url = input.photoUrl?.trim() || null;
    if (input.experienceYears !== undefined) {
      patch.experience_years = Math.max(1, Math.min(40, Number(input.experienceYears) || 3));
    }
    if (input.active !== undefined) patch.active = Boolean(input.active);

    const { data, error } = await supabase
      .from('barbers')
      .update(patch)
      .eq('id', barberId)
      .eq('barbershop_id', session.barbershopId)
      .select('*')
      .single();

    if (error || !data) {
      throw new BookingError('Não foi possível actualizar o barbeiro.', 500, 'DB_ERROR');
    }

    return {
      barber: {
        id: data.id,
        barbershopId: data.barbershop_id,
        name: data.name,
        phone: data.phone ?? '+244 923 000 000',
        specialty: data.specialty ?? '',
        photoUrl: data.photo_url ?? null,
        experienceYears: data.experience_years ?? 3,
        avatarInitials: data.avatar_initials ?? computeInitials(data.name),
        active: data.active ?? true,
      },
    };
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const index = snapshot.barbers.findIndex((b) => b.id === barberId);
  if (index === -1) {
    throw new BookingError('Barbeiro não encontrado.', 404, 'BARBER_NOT_FOUND');
  }

  const current = snapshot.barbers[index];
  const nextName = input.name !== undefined ? input.name.trim() : current.name;
  if (nextName.length < 2) {
    throw new BookingError('Nome do barbeiro inválido.', 400, 'INVALID_BARBER_NAME');
  }

  const updated: DemoBarberRecord = {
    ...current,
    name: nextName,
    avatarInitials: computeInitials(nextName),
    phone: input.phone !== undefined ? normalizeAngolaPhone(input.phone) : current.phone,
    specialty: input.specialty !== undefined ? input.specialty.trim() : current.specialty,
    photoUrl: input.photoUrl !== undefined ? input.photoUrl?.trim() || null : current.photoUrl,
    experienceYears:
      input.experienceYears !== undefined
        ? Math.max(1, Math.min(40, Number(input.experienceYears) || 3))
        : current.experienceYears,
    active: input.active !== undefined ? Boolean(input.active) : current.active,
  };

  const nextBarbers = [...snapshot.barbers];
  nextBarbers[index] = updated;

  return {
    barber: updated,
    demoPartial: { barbers: nextBarbers },
  };
}

export async function listServices(session: AuthSession): Promise<BarberService[]> {
  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const { data } = await supabase
      .from('services')
      .select('*')
      .eq('barbershop_id', session.barbershopId)
      .order('sort_order', { ascending: true });

    return (data ?? []).map((row) => ({
      id: row.id,
      barbershopId: row.barbershop_id,
      name: row.name,
      description: row.description ?? '',
      priceKz: row.price_kz,
      durationMinutes: row.duration_minutes ?? 30,
      sortOrder: row.sort_order ?? 0,
      active: row.active ?? true,
    }));
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  return snapshot.services;
}

export interface ServiceUpsertInput {
  name: string;
  description?: string;
  priceKz: number;
  durationMinutes: number;
  active?: boolean;
}

export async function createService(
  session: AuthSession,
  input: ServiceUpsertInput
): Promise<{ service: BarberService; demoPartial?: Partial<DemoStoreSnapshot> }> {
  const name = input.name?.trim() ?? '';
  const description = input.description?.trim() ?? '';
  const priceKz = Math.round(Number(input.priceKz));
  const durationMinutes = Math.round(Number(input.durationMinutes) || 30);

  if (name.length < 2) {
    throw new BookingError('Indique o nome do serviço.', 400, 'INVALID_SERVICE_NAME');
  }
  if (!Number.isFinite(priceKz) || priceKz < 100) {
    throw new BookingError('Indique um preço válido em Kwanzas (Kz).', 400, 'INVALID_PRICE');
  }
  if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 180) {
    throw new BookingError('Duração inválida (entre 15 e 180 minutos).', 400, 'INVALID_DURATION');
  }

  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const { data, error } = await supabase
      .from('services')
      .insert({
        barbershop_id: session.barbershopId,
        name,
        description,
        price_kz: priceKz,
        duration_minutes: durationMinutes,
        sort_order: 10,
        active: true,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new BookingError('Erro ao criar serviço na base de dados.', 500, 'DB_ERROR');
    }

    return {
      service: {
        id: data.id,
        barbershopId: data.barbershop_id,
        name: data.name,
        description: data.description ?? '',
        priceKz: data.price_kz,
        durationMinutes: data.duration_minutes ?? 30,
        sortOrder: data.sort_order ?? 10,
        active: data.active ?? true,
      },
    };
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const newService: BarberService = {
    id: crypto.randomUUID(),
    barbershopId: session.barbershopId,
    name,
    description,
    priceKz,
    durationMinutes,
    sortOrder: snapshot.services.length + 1,
    active: true,
  };

  return {
    service: newService,
    demoPartial: { services: [...snapshot.services, newService] },
  };
}

export async function updateService(
  session: AuthSession,
  serviceId: string,
  input: Partial<ServiceUpsertInput>
): Promise<{ service: BarberService; demoPartial?: Partial<DemoStoreSnapshot> }> {
  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) {
      if (input.name.trim().length < 2) {
        throw new BookingError('Nome do serviço inválido.', 400, 'INVALID_SERVICE_NAME');
      }
      patch.name = input.name.trim();
    }
    if (input.description !== undefined) patch.description = input.description.trim();
    if (input.priceKz !== undefined) {
      const priceKz = Math.round(Number(input.priceKz));
      if (!Number.isFinite(priceKz) || priceKz < 100) {
        throw new BookingError('Preço inválido em Kz.', 400, 'INVALID_PRICE');
      }
      patch.price_kz = priceKz;
    }
    if (input.durationMinutes !== undefined) {
      const duration = Math.round(Number(input.durationMinutes));
      if (!Number.isFinite(duration) || duration < 15 || duration > 180) {
        throw new BookingError('Duração inválida.', 400, 'INVALID_DURATION');
      }
      patch.duration_minutes = duration;
    }
    if (input.active !== undefined) {
      patch.active = Boolean(input.active);
    }

    const { data, error } = await supabase
      .from('services')
      .update(patch)
      .eq('id', serviceId)
      .eq('barbershop_id', session.barbershopId)
      .select('*')
      .single();

    if (error || !data) {
      throw new BookingError('Não foi possível actualizar o serviço.', 500, 'DB_ERROR');
    }

    return {
      service: {
        id: data.id,
        barbershopId: data.barbershop_id,
        name: data.name,
        description: data.description ?? '',
        priceKz: data.price_kz,
        durationMinutes: data.duration_minutes ?? 30,
        sortOrder: data.sort_order ?? 0,
        active: data.active ?? true,
      },
    };
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const index = snapshot.services.findIndex((s) => s.id === serviceId);
  if (index === -1) {
    throw new BookingError('Serviço não encontrado.', 404, 'SERVICE_NOT_FOUND');
  }

  const current = snapshot.services[index];
  const updated: BarberService = {
    ...current,
    name: input.name !== undefined ? input.name.trim() : current.name,
    description: input.description !== undefined ? input.description.trim() : current.description,
    priceKz: input.priceKz !== undefined ? Math.round(Number(input.priceKz)) : current.priceKz,
    durationMinutes:
      input.durationMinutes !== undefined
        ? Math.round(Number(input.durationMinutes))
        : current.durationMinutes,
    active: input.active !== undefined ? Boolean(input.active) : current.active !== false,
  };

  if (updated.name.length < 2) {
    throw new BookingError('Nome do serviço inválido.', 400, 'INVALID_SERVICE_NAME');
  }
  if (!Number.isFinite(updated.priceKz) || updated.priceKz < 100) {
    throw new BookingError('Preço inválido em Kz.', 400, 'INVALID_PRICE');
  }

  const nextServices = [...snapshot.services];
  nextServices[index] = updated;

  return {
    service: updated,
    demoPartial: { services: nextServices },
  };
}

export async function deleteService(
  session: AuthSession,
  serviceId: string
): Promise<{ demoPartial?: Partial<DemoStoreSnapshot> }> {
  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const { error } = await supabase
      .from('services')
      .delete()
      .eq('id', serviceId)
      .eq('barbershop_id', session.barbershopId);

    // Se houver marcações históricas referenciando este serviço, desactiva em segurança
    if (error && error.code === '23503') {
      const { error: softErr } = await supabase
        .from('services')
        .update({ active: false })
        .eq('id', serviceId)
        .eq('barbershop_id', session.barbershopId);
      if (softErr) {
        throw new BookingError('Não foi possível remover o serviço.', 500, 'DB_ERROR');
      }
      return {};
    }

    if (error) {
      throw new BookingError('Não foi possível remover o serviço.', 500, 'DB_ERROR');
    }
    return {};
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const nextServices = snapshot.services.filter((s) => s.id !== serviceId);
  return { demoPartial: { services: nextServices } };
}

export interface BarbershopSettingsData {
  slug: string;
  name: string;
  tagline: string;
  whatsapp: string;
  city: string;
  neighborhood: string;
  openingHour: number;
  closingHour: number;
  workingDays: number[];
  logoUrl: string | null;
  mode: AuthSession['mode'];
}

export async function getBarbershopSettings(
  session: AuthSession
): Promise<BarbershopSettingsData> {
  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const { data } = await supabase
      .from('barbershops')
      .select('*')
      .eq('id', session.barbershopId)
      .maybeSingle();

    if (data) {
      return {
        slug: data.slug,
        name: data.name,
        tagline: data.tagline ?? '',
        whatsapp: data.whatsapp ?? data.phone ?? '+244 923 456 789',
        city: data.city ?? 'Luanda',
        neighborhood: data.neighborhood ?? '',
        openingHour: data.opening_hour ?? 8,
        closingHour: data.closing_hour ?? 20,
        workingDays: normalizeWorkingDays(data.working_days),
        logoUrl: data.logo_url ?? null,
        mode: 'supabase',
      };
    }
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const cfg = snapshot.config;
  return {
    slug: session.barbershopSlug,
    name: cfg.name,
    tagline: cfg.tagline,
    whatsapp: cfg.whatsapp,
    city: cfg.city,
    neighborhood: cfg.neighborhood,
    openingHour: cfg.openingHour,
    closingHour: cfg.closingHour,
    workingDays: normalizeWorkingDays(cfg.workingDays),
    logoUrl: cfg.logoUrl ?? null,
    mode: 'demo',
  };
}

export async function updateBarbershopSettings(
  session: AuthSession,
  input: Partial<DemoBarbershopConfig>
): Promise<{
  settings: BarbershopSettingsData;
  demoPartial?: Partial<DemoStoreSnapshot>;
}> {
  const current = await getBarbershopSettings(session);

  const name = (input.name ?? current.name).trim();
  const tagline = (input.tagline ?? current.tagline).trim();
  const rawWhatsapp = (input.whatsapp ?? current.whatsapp).trim();
  const city = (input.city ?? current.city).trim() || 'Luanda';
  const neighborhood = (input.neighborhood ?? current.neighborhood).trim();
  const openingHour = Math.floor(Number(input.openingHour ?? current.openingHour));
  const closingHour = Math.floor(Number(input.closingHour ?? current.closingHour));
  const workingDays = normalizeWorkingDays(input.workingDays ?? current.workingDays);
  const logoUrl =
    input.logoUrl !== undefined ? (input.logoUrl?.trim() || null) : current.logoUrl;

  if (name.length < 2) {
    throw new BookingError('O nome da barbearia deve ter pelo menos 2 caracteres.', 400, 'INVALID_NAME');
  }
  if (!isValidAngolaPhone(rawWhatsapp)) {
    throw new BookingError(
      'Indique um WhatsApp angolano válido (ex: +244 923 456 789).',
      400,
      'INVALID_PHONE'
    );
  }
  if (!Number.isInteger(openingHour) || openingHour < 5 || openingHour > 22) {
    throw new BookingError('Hora de abertura inválida (entre 05h e 22h).', 400, 'INVALID_HOURS');
  }
  if (!Number.isInteger(closingHour) || closingHour <= openingHour || closingHour > 24) {
    throw new BookingError(
      'A hora de fecho deve ser superior à hora de abertura (até 24h).',
      400,
      'INVALID_HOURS'
    );
  }

  const whatsapp = normalizeAngolaPhone(rawWhatsapp);
  const address = [neighborhood, city].filter(Boolean).join(', ') + ' — Angola';

  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const fullPatch: Record<string, unknown> = {
      name,
      tagline,
      phone: whatsapp,
      whatsapp,
      city,
      neighborhood,
      address,
      opening_hour: openingHour,
      closing_hour: closingHour,
      working_days: workingDays,
      logo_url: logoUrl,
    };

    let updateRes = await supabase
      .from('barbershops')
      .update(fullPatch)
      .eq('id', session.barbershopId)
      .select('*')
      .single();

    if (updateRes.error && updateRes.error.code === '42703') {
      updateRes = await supabase
        .from('barbershops')
        .update({
          name,
          tagline,
          phone: whatsapp,
          address,
          opening_hour: openingHour,
          closing_hour: closingHour,
        })
        .eq('id', session.barbershopId)
        .select('*')
        .single();
    }

    if (updateRes.error) {
      throw new BookingError('Não foi possível guardar as definições na base de dados.', 500, 'DB_ERROR');
    }

    return {
      settings: {
        slug: session.barbershopSlug,
        name,
        tagline,
        whatsapp,
        city,
        neighborhood,
        openingHour,
        closingHour,
        workingDays,
        logoUrl,
        mode: 'supabase',
      },
    };
  }

  const nextConfig: DemoBarbershopConfig = {
    name,
    tagline,
    whatsapp,
    city,
    neighborhood,
    openingHour,
    closingHour,
    workingDays,
    logoUrl,
  };

  return {
    settings: {
      slug: session.barbershopSlug,
      ...nextConfig,
      mode: 'demo',
    },
    demoPartial: { config: nextConfig },
  };
}

export async function getBarberAgendaData(
  session: AuthSession,
  dateInput?: string
): Promise<BarberAgendaData> {
  if (!session.barberId) {
    throw new BookingError('Conta de barbeiro sem barbeiro associado.', 400, 'MISSING_BARBER');
  }

  const today = getLuandaNow().date;
  const targetDate = dateInput && isValidIsoDate(dateInput) ? dateInput : today;

  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const [{ data: barberRow }, { data: apptsRows }, { data: blocksRows }, { data: servicesRows }] =
      await Promise.all([
        supabase
          .from('barbers')
          .select('id, name, specialty')
          .eq('id', session.barberId)
          .maybeSingle(),
        supabase
          .from('appointments')
          .select('*')
          .eq('barber_id', session.barberId)
          .eq('appointment_date', targetDate)
          .order('appointment_time', { ascending: true }),
        supabase
          .from('barber_blocks')
          .select('*')
          .eq('barber_id', session.barberId)
          .eq('block_date', targetDate)
          .order('block_time', { ascending: true }),
        supabase.from('services').select('id, name').eq('barbershop_id', session.barbershopId),
      ]);

    const serviceMap = new Map<string, string>();
    (servicesRows ?? []).forEach((s) => serviceMap.set(s.id, s.name));

    const appointments: AppointmentRecord[] = (apptsRows ?? []).map((row) => ({
      id: row.id,
      referenceCode: row.reference_code,
      barbershopSlug: session.barbershopSlug,
      barbershopName: session.barbershopName,
      serviceId: row.service_id,
      serviceName: serviceMap.get(row.service_id) ?? 'Serviço',
      priceKz: row.price_kz,
      barberId: row.barber_id,
      barberName: barberRow?.name ?? session.barberName ?? 'Barbeiro',
      date: row.appointment_date,
      time: row.appointment_time,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      status: row.status as AppointmentStatus,
      paymentMethod: row.payment_method ? normalizePaymentMethod(row.payment_method) : null,
      paymentStatus:
        row.payment_status === 'pago' || row.payment_status === 'pendente'
          ? row.payment_status
          : 'pago_no_local',
      paymentChannel: row.payment_channel === 'online' ? 'online' : 'local',
      paymentReference: row.payment_reference ?? null,
      notes: row.notes ?? undefined,
      createdAt: row.created_at,
      completedAt: row.completed_at ?? null,
      mode: 'supabase',
    }));

    const blocks: BarberBlock[] = (blocksRows ?? []).map((row) => ({
      id: row.id,
      barbershopId: row.barbershop_id,
      barberId: row.barber_id,
      date: row.block_date,
      time: row.block_time,
      reason: row.reason as BlockReason,
      notes: row.notes ?? undefined,
      createdAt: row.created_at,
    }));

    const completed = appointments.filter((a) => a.status === 'concluida');
    const pending = appointments.filter(
      (a) => a.status === 'pendente' || a.status === 'confirmada'
    );

    return {
      date: targetDate,
      barber: {
        id: session.barberId,
        name: barberRow?.name ?? session.barberName ?? session.fullName,
        specialty: barberRow?.specialty ?? 'Barbeiro Profissional',
      },
      appointments,
      blocks,
      revenueTodayKz: completed.reduce((sum, a) => sum + a.priceKz, 0),
      completedToday: completed.length,
      pendingToday: pending.length,
      mode: 'supabase',
    };
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const barberInfo = snapshot.barbers.find((b) => b.id === session.barberId);
  const appointments = snapshot.appointments
    .filter((a) => a.barberId === session.barberId && a.date === targetDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const blocks = snapshot.blocks
    .filter((b) => b.barberId === session.barberId && b.date === targetDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const completed = appointments.filter((a) => a.status === 'concluida');
  const pending = appointments.filter(
    (a) => a.status === 'pendente' || a.status === 'confirmada'
  );

  return {
    date: targetDate,
    barber: {
      id: session.barberId,
      name: barberInfo?.name ?? session.barberName ?? session.fullName,
      specialty: barberInfo?.specialty ?? 'Barbeiro Profissional',
    },
    appointments,
    blocks,
    revenueTodayKz: completed.reduce((sum, a) => sum + a.priceKz, 0),
    completedToday: completed.length,
    pendingToday: pending.length,
    mode: 'demo',
  };
}

export async function createBarberBlocks(
  session: AuthSession,
  input: { date: string; times: string[]; reason: BlockReason; notes?: string }
): Promise<{ blocks: BarberBlock[]; demoPartial?: Partial<DemoStoreSnapshot> }> {
  if (!session.barberId) {
    throw new BookingError('Conta sem barbeiro associado.', 400, 'MISSING_BARBER');
  }

  if (!isValidIsoDate(input.date)) {
    throw new BookingError('Data inválida para bloqueio.', 400, 'INVALID_DATE');
  }

  if (input.reason !== 'almoco' && input.reason !== 'folga') {
    throw new BookingError('Motivo inválido. Escolha Almoço ou Folga.', 400, 'INVALID_REASON');
  }

  const validTimes = Array.from(new Set(input.times)).filter((time) =>
    isValidTimeSlot(time, 5, 24, 30)
  );
  if (validTimes.length === 0) {
    throw new BookingError(
      'Seleccione pelo menos um horário válido entre 08:00 e 19:30.',
      400,
      'INVALID_TIME'
    );
  }

  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    const rowsToInsert = validTimes.map((time) => ({
      barbershop_id: session.barbershopId,
      barber_id: session.barberId!,
      block_date: input.date,
      block_time: time,
      reason: input.reason,
      notes: input.notes?.trim() || null,
    }));

    const { data, error } = await supabase
      .from('barber_blocks')
      .upsert(rowsToInsert, { onConflict: 'barber_id,block_date,block_time' })
      .select('*');

    if (error || !data) {
      throw new BookingError('Não foi possível bloquear os horários seleccionados.', 500, 'DB_ERROR');
    }

    return {
      blocks: data.map((row) => ({
        id: row.id,
        barbershopId: row.barbershop_id,
        barberId: row.barber_id,
        date: row.block_date,
        time: row.block_time,
        reason: row.reason as BlockReason,
        notes: row.notes ?? undefined,
        createdAt: row.created_at,
      })),
    };
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const created: BarberBlock[] = [];
  const nextBlocks = [...snapshot.blocks];

  for (const time of validTimes) {
    const existingIndex = nextBlocks.findIndex(
      (b) => b.barberId === session.barberId && b.date === input.date && b.time === time
    );

    const blockRecord: BarberBlock = {
      id: existingIndex >= 0 ? nextBlocks[existingIndex].id : crypto.randomUUID(),
      barbershopId: session.barbershopId,
      barberId: session.barberId,
      date: input.date,
      time,
      reason: input.reason,
      notes: input.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      nextBlocks[existingIndex] = blockRecord;
    } else {
      nextBlocks.push(blockRecord);
    }
    created.push(blockRecord);
  }

  return {
    blocks: created,
    demoPartial: { blocks: nextBlocks },
  };
}

export async function deleteBarberBlock(
  session: AuthSession,
  blockId: string
): Promise<{ demoPartial?: Partial<DemoStoreSnapshot> }> {
  const supabase =
    session.mode === 'supabase' ? getAuthenticatedSupabaseClient(session.accessToken) : null;

  if (supabase) {
    let query = supabase.from('barber_blocks').delete().eq('id', blockId);
    if (session.role === 'barbeiro' && session.barberId) {
      query = query.eq('barber_id', session.barberId);
    } else {
      query = query.eq('barbershop_id', session.barbershopId);
    }

    const { error } = await query;
    if (error) {
      throw new BookingError('Não foi possível desbloquear o horário.', 500, 'DB_ERROR');
    }
    return {};
  }

  const snapshot = readDemoSnapshot(session.barbershopId, session.barbershopSlug);
  const nextBlocks = snapshot.blocks.filter((b) => {
    if (b.id !== blockId) return true;
    if (session.role === 'barbeiro' && b.barberId !== session.barberId) return true;
    return false;
  });

  return { demoPartial: { blocks: nextBlocks } };
}
