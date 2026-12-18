import { BUSINESS_HOURS, DEFAULT_BARBERS, DEFAULT_SERVICES } from './constants';
import { readDemoSnapshot } from './demo-state';
import {
  formatSlugToBarbershopName,
  generateReferenceCode,
  getIsoWeekday,
  isValidAngolaPhone,
  isValidIsoDate,
  isValidTimeSlot,
  normalizeAngolaPhone,
  normalizeSlug,
  normalizeWorkingDays,
} from './format';
import { getBarbershopPlatformInfo, listDemoBarbershops } from './platform-repository';
import { getSupabaseClient } from './supabase';
import type {
  AppointmentRecord,
  AvailabilityResponse,
  Barber,
  Barbershop,
  BarbershopProfile,
  BarberService,
  CreateAppointmentInput,
} from '@/types/booking';

export class BookingError extends Error {
  status: number;
  code: string;
  details?: string;

  constructor(
    message: string,
    status: number = 400,
    code: string = 'VALIDATION_ERROR',
    details?: string
  ) {
    super(message);
    this.name = 'BookingError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function buildFallbackProfile(rawSlug: string): BarbershopProfile {
  const slug = normalizeSlug(rawSlug);
  const barbershopId = `demo-${slug}`;
  const registered = listDemoBarbershops().find((shop) => shop.slug === slug);
  const snapshot = readDemoSnapshot(
    barbershopId,
    slug,
    registered
      ? {
          config: {
            name: registered.name,
            city: registered.city,
            whatsapp: registered.phone,
            tagline: `Barbearia Premium em ${registered.city} · Atendimento por Marcação`,
          },
          owner: {
            name: registered.ownerName,
            phone: registered.phone,
            email: registered.ownerEmail,
          },
        }
      : undefined
  );

  const cfg = snapshot.config;
  const locationParts = [cfg.neighborhood, cfg.city].filter(Boolean);
  const formattedAddress =
    locationParts.length > 0 ? `${locationParts.join(', ')} — Angola` : 'Luanda, Angola';

  const barbershop: Barbershop = {
    id: barbershopId,
    slug,
    name: cfg.name || registered?.name || formatSlugToBarbershopName(slug),
    tagline: cfg.tagline,
    address: formattedAddress,
    city: cfg.city || 'Luanda',
    neighborhood: cfg.neighborhood || '',
    phone: cfg.whatsapp || registered?.phone || '+244 923 456 789',
    whatsapp: cfg.whatsapp || registered?.phone || '+244 923 456 789',
    logoUrl: cfg.logoUrl ?? null,
    openingHour: cfg.openingHour,
    closingHour: cfg.closingHour,
    workingDays: normalizeWorkingDays(cfg.workingDays),
    slotIntervalMinutes: BUSINESS_HOURS.slotIntervalMinutes,
  };

  const services: BarberService[] = snapshot.services
    .filter((service) => service.active !== false)
    .map((service) => ({
      ...service,
      barbershopId,
    }));

  const barbers: Barber[] = snapshot.barbers
    .filter((barber) => barber.active !== false)
    .map((barber) => ({
      ...barber,
      barbershopId,
    }));

  return {
    barbershop,
    services,
    barbers,
    mode: 'demo',
  };
}

export async function getBarbershopProfile(rawSlug: string): Promise<BarbershopProfile> {
  const slug = normalizeSlug(rawSlug);
  const supabase = getSupabaseClient();

  if (!supabase) {
    return buildFallbackProfile(slug);
  }

  try {
    const { data: shop, error: shopError } = await supabase
      .from('barbershops')
      .select('*')
      .eq('slug', slug)
      .eq('active', true)
      .maybeSingle();

    if (shopError || !shop) {
      return buildFallbackProfile(slug);
    }

    const [{ data: servicesRows }, { data: barbersRows }] = await Promise.all([
      supabase
        .from('services')
        .select('*')
        .eq('barbershop_id', shop.id)
        .eq('active', true)
        .order('sort_order', { ascending: true }),
      supabase
        .from('barbers')
        .select('*')
        .eq('barbershop_id', shop.id)
        .eq('active', true)
        .order('created_at', { ascending: true }),
    ]);

    const services: BarberService[] =
      servicesRows && servicesRows.length > 0
        ? servicesRows.map((row) => ({
            id: row.id,
            barbershopId: row.barbershop_id,
            name: row.name,
            description: row.description ?? '',
            priceKz: row.price_kz,
            durationMinutes: row.duration_minutes ?? 30,
            sortOrder: row.sort_order ?? 0,
            active: row.active ?? true,
          }))
        : DEFAULT_SERVICES.map((s) => ({ ...s, barbershopId: shop.id, active: true }));

    const barbers: Barber[] =
      barbersRows && barbersRows.length > 0
        ? barbersRows.map((row) => ({
            id: row.id,
            barbershopId: row.barbershop_id,
            name: row.name,
            specialty: row.specialty ?? 'Barbeiro Profissional',
            experienceYears: row.experience_years ?? 3,
            avatarInitials: row.avatar_initials ?? row.name.slice(0, 2).toUpperCase(),
            phone: row.phone ?? '+244 923 000 000',
            photoUrl: row.photo_url ?? null,
            email: row.email ?? null,
            active: row.active ?? true,
          }))
        : DEFAULT_BARBERS.map((b) => ({ ...b, barbershopId: shop.id, active: true }));

    const city = shop.city ?? 'Luanda';
    const neighborhood = shop.neighborhood ?? '';
    const whatsapp = shop.whatsapp ?? shop.phone ?? '+244 923 456 789';
    const locationParts = [neighborhood, city].filter(Boolean);
    const address =
      locationParts.length > 0
        ? `${locationParts.join(', ')} — Angola`
        : shop.address ?? 'Luanda, Angola';

    return {
      barbershop: {
        id: shop.id,
        slug: shop.slug,
        name: shop.name,
        tagline: shop.tagline ?? 'Barbearia Premium em Angola',
        address,
        city,
        neighborhood,
        phone: shop.phone ?? whatsapp,
        whatsapp,
        logoUrl: shop.logo_url ?? null,
        openingHour: shop.opening_hour ?? BUSINESS_HOURS.openingHour,
        closingHour: shop.closing_hour ?? BUSINESS_HOURS.closingHour,
        workingDays: normalizeWorkingDays(shop.working_days),
        slotIntervalMinutes: shop.slot_interval_minutes ?? BUSINESS_HOURS.slotIntervalMinutes,
      },
      services,
      barbers,
      mode: 'supabase',
    };
  } catch {
    return buildFallbackProfile(slug);
  }
}

export async function getBookedSlots(
  rawSlug: string,
  barberId: string,
  date: string
): Promise<AvailabilityResponse> {
  const slug = normalizeSlug(rawSlug);

  if (!barberId || !isValidIsoDate(date)) {
    throw new BookingError(
      'Barbeiro ou data inválidos para consulta de horários.',
      400,
      'INVALID_QUERY'
    );
  }

  const platformInfo = await getBarbershopPlatformInfo(slug);
  if (platformInfo.status === 'bloqueada') {
    throw new BookingError(
      'Barbearia temporariamente indisponível.',
      403,
      'BARBERSHOP_BLOCKED'
    );
  }

  const profile = await getBarbershopProfile(slug);
  const supabase = getSupabaseClient();

  if (supabase && profile.mode === 'supabase') {
    const [{ data: apptsData, error: apptsError }, { data: blocksData }] = await Promise.all([
      supabase
        .from('appointments')
        .select('appointment_time')
        .eq('barber_id', barberId)
        .eq('appointment_date', date)
        .neq('status', 'cancelada'),
      supabase
        .from('barber_blocks')
        .select('block_time')
        .eq('barber_id', barberId)
        .eq('block_date', date),
    ]);

    if (!apptsError && apptsData) {
      const merged = new Set<string>();
      apptsData.forEach((row) => merged.add(row.appointment_time));
      (blocksData ?? []).forEach((row) => merged.add(row.block_time));

      return {
        barbershopSlug: slug,
        barberId,
        date,
        bookedSlots: Array.from(merged),
        mode: 'supabase',
      };
    }
  }

  const snapshot = readDemoSnapshot(profile.barbershop.id, slug);
  const merged = new Set<string>();

  snapshot.appointments
    .filter(
      (item) =>
        item.barberId === barberId &&
        item.date === date &&
        item.status !== 'cancelada'
    )
    .forEach((item) => merged.add(item.time));

  snapshot.blocks
    .filter((block) => block.barberId === barberId && block.date === date)
    .forEach((block) => merged.add(block.time));

  return {
    barbershopSlug: slug,
    barberId,
    date,
    bookedSlots: Array.from(merged),
    mode: 'demo',
  };
}

export interface CreateAppointmentResult {
  appointment: AppointmentRecord;
  demoAppointments?: AppointmentRecord[];
}

export async function createAppointment(
  input: CreateAppointmentInput
): Promise<CreateAppointmentResult> {
  const slug = normalizeSlug(input.barbershopSlug);
  const customerName = input.customerName?.trim() ?? '';
  const rawPhone = input.customerPhone?.trim() ?? '';
  const notes = input.notes?.trim() || undefined;

  if (customerName.length < 2) {
    throw new BookingError('Por favor, indique o seu nome completo.', 400, 'INVALID_NAME');
  }

  if (!isValidAngolaPhone(rawPhone)) {
    throw new BookingError(
      'Indique um número de telemóvel angolano válido (ex: +244 923 456 789).',
      400,
      'INVALID_PHONE'
    );
  }

  if (!isValidIsoDate(input.date)) {
    throw new BookingError('Data de marcação inválida.', 400, 'INVALID_DATE');
  }

  const platformInfo = await getBarbershopPlatformInfo(slug);
  if (platformInfo.status === 'bloqueada') {
    throw new BookingError(
      'Barbearia temporariamente indisponível.',
      403,
      'BARBERSHOP_BLOCKED'
    );
  }

  const profile = await getBarbershopProfile(slug);

  const chosenWeekday = getIsoWeekday(input.date);
  if (!profile.barbershop.workingDays.includes(chosenWeekday)) {
    throw new BookingError(
      `${profile.barbershop.name} encontra-se fechada neste dia da semana. Escolha outra data.`,
      400,
      'SHOP_CLOSED_DAY'
    );
  }

  if (
    !isValidTimeSlot(
      input.time,
      profile.barbershop.openingHour,
      profile.barbershop.closingHour,
      profile.barbershop.slotIntervalMinutes
    )
  ) {
    const openStr = `${String(profile.barbershop.openingHour).padStart(2, '0')}:00`;
    const closeStr = `${String(profile.barbershop.closingHour).padStart(2, '0')}:00`;
    throw new BookingError(
      `Horário fora do funcionamento desta barbearia (${openStr} às ${closeStr}, intervalos de ${profile.barbershop.slotIntervalMinutes} minutos).`,
      400,
      'INVALID_TIME'
    );
  }

  const selectedService = profile.services.find((s) => s.id === input.serviceId);
  if (!selectedService) {
    throw new BookingError('O serviço seleccionado não foi encontrado.', 404, 'SERVICE_NOT_FOUND');
  }

  const selectedBarber = profile.barbers.find((b) => b.id === input.barberId);
  if (!selectedBarber) {
    throw new BookingError('O barbeiro seleccionado não foi encontrado.', 404, 'BARBER_NOT_FOUND');
  }

  const normalizedPhone = normalizeAngolaPhone(rawPhone);
  const referenceCode = generateReferenceCode();
  const isPaidOnline =
    input.paymentChoice === 'multicaixa_express' && input.paymentApprovedOnline === true;
  const paymentStatus = isPaidOnline ? 'pago' : 'pago_no_local';
  const paymentChannel = isPaidOnline ? 'online' : 'local';
  const paymentMethod = isPaidOnline ? 'multicaixa_express' : null;
  const paymentReference = isPaidOnline ? input.paymentReference ?? null : null;
  const supabase = getSupabaseClient();

  if (supabase && profile.mode === 'supabase') {
    const [{ data: existing, error: checkError }, { data: existingBlock }] = await Promise.all([
      supabase
        .from('appointments')
        .select('id')
        .eq('barber_id', selectedBarber.id)
        .eq('appointment_date', input.date)
        .eq('appointment_time', input.time)
        .neq('status', 'cancelada')
        .maybeSingle(),
      supabase
        .from('barber_blocks')
        .select('id, reason')
        .eq('barber_id', selectedBarber.id)
        .eq('block_date', input.date)
        .eq('block_time', input.time)
        .maybeSingle(),
    ]);

    if (checkError) {
      throw new BookingError(
        'Não foi possível verificar a disponibilidade do horário.',
        500,
        'DB_ERROR'
      );
    }

    if (existing) {
      throw new BookingError(
        `O horário ${input.time} já está ocupado para ${selectedBarber.name}. Escolha outra hora ou outro barbeiro.`,
        409,
        'SLOT_CONFLICT'
      );
    }

    if (existingBlock) {
      const reasonLabel = existingBlock.reason === 'almoco' ? 'almoço' : 'folga';
      throw new BookingError(
        `O horário ${input.time} está indisponível (${reasonLabel}) para ${selectedBarber.name}. Escolha outra hora.`,
        409,
        'SLOT_BLOCKED'
      );
    }

    let initialStatus: 'pendente' | 'confirmada' = isPaidOnline ? 'confirmada' : 'pendente';
    const fullInsertPayload: Record<string, unknown> = {
      reference_code: referenceCode,
      barbershop_id: profile.barbershop.id,
      service_id: selectedService.id,
      barber_id: selectedBarber.id,
      customer_name: customerName,
      customer_phone: normalizedPhone,
      appointment_date: input.date,
      appointment_time: input.time,
      price_kz: selectedService.priceKz,
      status: initialStatus,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      payment_channel: paymentChannel,
      payment_reference: paymentReference,
      notes: notes ?? null,
    };

    let insertResult = await supabase
      .from('appointments')
      .insert(fullInsertPayload)
      .select('id, reference_code, created_at')
      .single();

    // Compatibilidade com bases de dados sem 003/004 ou 002 aplicadas
    if (insertResult.error && (insertResult.error.code === '42703' || insertResult.error.code === '23514')) {
      if (insertResult.error.code === '23514') {
        initialStatus = 'confirmada';
      }
      insertResult = await supabase
        .from('appointments')
        .insert({
          reference_code: referenceCode,
          barbershop_id: profile.barbershop.id,
          service_id: selectedService.id,
          barber_id: selectedBarber.id,
          customer_name: customerName,
          customer_phone: normalizedPhone,
          appointment_date: input.date,
          appointment_time: input.time,
          price_kz: selectedService.priceKz,
          status: initialStatus,
          notes: notes ?? null,
        })
        .select('id, reference_code, created_at')
        .single();
    }

    if (insertResult.error || !insertResult.data) {
      if (insertResult.error?.code === '23505') {
        throw new BookingError(
          `O horário ${input.time} já foi reservado para ${selectedBarber.name}. Escolha outra hora ou outro barbeiro.`,
          409,
          'SLOT_CONFLICT'
        );
      }
      throw new BookingError('Erro ao gravar a marcação na base de dados.', 500, 'DB_INSERT_ERROR');
    }

    return {
      appointment: {
        id: insertResult.data.id,
        referenceCode: insertResult.data.reference_code,
        barbershopSlug: slug,
        barbershopName: profile.barbershop.name,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        priceKz: selectedService.priceKz,
        barberId: selectedBarber.id,
        barberName: selectedBarber.name,
        date: input.date,
        time: input.time,
        customerName,
        customerPhone: normalizedPhone,
        status: initialStatus,
        paymentMethod,
        paymentStatus,
        paymentChannel,
        paymentReference,
        notes,
        createdAt: insertResult.data.created_at,
        mode: 'supabase',
      },
    };
  }

  // Modo demonstração: valida marcações duplicadas E bloqueios (Almoço/Folga)
  const snapshot = readDemoSnapshot(profile.barbershop.id, slug);
  const conflict = snapshot.appointments.some(
    (item) =>
      item.barberId === selectedBarber.id &&
      item.date === input.date &&
      item.time === input.time &&
      item.status !== 'cancelada'
  );

  if (conflict) {
    throw new BookingError(
      `O horário ${input.time} já está reservado para ${selectedBarber.name}. Escolha outra hora ou outro barbeiro.`,
      409,
      'SLOT_CONFLICT'
    );
  }

  const blockConflict = snapshot.blocks.find(
    (block) =>
      block.barberId === selectedBarber.id &&
      block.date === input.date &&
      block.time === input.time
  );

  if (blockConflict) {
    const reasonLabel = blockConflict.reason === 'almoco' ? 'almoço' : 'folga';
    throw new BookingError(
      `O horário ${input.time} está bloqueado (${reasonLabel}) para ${selectedBarber.name}. Escolha outra hora.`,
      409,
      'SLOT_BLOCKED'
    );
  }

  const record: AppointmentRecord = {
    id: crypto.randomUUID(),
    referenceCode,
    barbershopSlug: slug,
    barbershopName: profile.barbershop.name,
    serviceId: selectedService.id,
    serviceName: selectedService.name,
    priceKz: selectedService.priceKz,
    barberId: selectedBarber.id,
    barberName: selectedBarber.name,
    date: input.date,
    time: input.time,
    customerName,
    customerPhone: normalizedPhone,
    status: isPaidOnline ? 'confirmada' : 'pendente',
    paymentMethod,
    paymentStatus,
    paymentChannel,
    paymentReference,
    notes,
    createdAt: new Date().toISOString(),
    mode: 'demo',
  };

  const nextAppointments = [...snapshot.appointments, record];
  return {
    appointment: record,
    demoAppointments: nextAppointments,
  };
}
