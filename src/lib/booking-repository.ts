import { BUSINESS_HOURS, DEFAULT_BARBERS, DEFAULT_SERVICES } from './constants';
import {
  formatSlugToBarbershopName,
  generateReferenceCode,
  isValidAngolaPhone,
  isValidIsoDate,
  isValidTimeSlot,
  normalizeAngolaPhone,
  normalizeSlug,
} from './format';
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

  constructor(message: string, status: number = 400, code: string = 'VALIDATION_ERROR') {
    super(message);
    this.name = 'BookingError';
    this.status = status;
    this.code = code;
  }
}

interface GlobalDemoStore {
  __barberproDemoAppointments?: AppointmentRecord[];
}

function getDemoStore(): AppointmentRecord[] {
  const g = globalThis as unknown as GlobalDemoStore;
  if (!g.__barberproDemoAppointments) {
    g.__barberproDemoAppointments = [];
  }
  return g.__barberproDemoAppointments;
}

function buildFallbackProfile(rawSlug: string): BarbershopProfile {
  const slug = normalizeSlug(rawSlug);
  const barbershopId = `demo-${slug}`;

  const barbershop: Barbershop = {
    id: barbershopId,
    slug,
    name: formatSlugToBarbershopName(slug),
    tagline: 'Barbearia Premium em Angola · Atendimento por Marcação',
    address: 'Luanda, Angola',
    phone: '+244 923 456 789',
    openingHour: BUSINESS_HOURS.openingHour,
    closingHour: BUSINESS_HOURS.closingHour,
    slotIntervalMinutes: BUSINESS_HOURS.slotIntervalMinutes,
  };

  const services: BarberService[] = DEFAULT_SERVICES.map((service) => ({
    ...service,
    barbershopId,
  }));

  const barbers: Barber[] = DEFAULT_BARBERS.map((barber) => ({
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
          }))
        : DEFAULT_SERVICES.map((s) => ({ ...s, barbershopId: shop.id }));

    const barbers: Barber[] =
      barbersRows && barbersRows.length > 0
        ? barbersRows.map((row) => ({
            id: row.id,
            barbershopId: row.barbershop_id,
            name: row.name,
            specialty: row.specialty ?? 'Barbeiro Profissional',
            experienceYears: row.experience_years ?? 3,
            avatarInitials: row.avatar_initials ?? row.name.slice(0, 2).toUpperCase(),
          }))
        : DEFAULT_BARBERS.map((b) => ({ ...b, barbershopId: shop.id }));

    return {
      barbershop: {
        id: shop.id,
        slug: shop.slug,
        name: shop.name,
        tagline: shop.tagline ?? 'Barbearia Premium em Angola',
        address: shop.address ?? 'Luanda, Angola',
        phone: shop.phone ?? '+244 923 456 789',
        openingHour: shop.opening_hour ?? BUSINESS_HOURS.openingHour,
        closingHour: shop.closing_hour ?? BUSINESS_HOURS.closingHour,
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
    throw new BookingError('Barbeiro ou data inválidos para consulta de horários.', 400, 'INVALID_QUERY');
  }

  const profile = await getBarbershopProfile(slug);
  const supabase = getSupabaseClient();

  if (supabase && profile.mode === 'supabase') {
    const { data, error } = await supabase
      .from('appointments')
      .select('appointment_time')
      .eq('barber_id', barberId)
      .eq('appointment_date', date)
      .neq('status', 'cancelada');

    if (!error && data) {
      return {
        barbershopSlug: slug,
        barberId,
        date,
        bookedSlots: data.map((row) => row.appointment_time),
        mode: 'supabase',
      };
    }
  }

  const bookedSlots = getDemoStore()
    .filter(
      (item) =>
        item.barbershopSlug === slug &&
        item.barberId === barberId &&
        item.date === date &&
        item.status !== 'cancelada'
    )
    .map((item) => item.time);

  return {
    barbershopSlug: slug,
    barberId,
    date,
    bookedSlots,
    mode: 'demo',
  };
}

export async function createAppointment(input: CreateAppointmentInput): Promise<AppointmentRecord> {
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

  const profile = await getBarbershopProfile(slug);

  if (
    !isValidTimeSlot(
      input.time,
      profile.barbershop.openingHour,
      profile.barbershop.closingHour,
      profile.barbershop.slotIntervalMinutes
    )
  ) {
    throw new BookingError(
      'Horário fora do funcionamento permitido (08:00 às 20:00, intervalos de 30 minutos).',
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
  const supabase = getSupabaseClient();

  if (supabase && profile.mode === 'supabase') {
    const { data: existing, error: checkError } = await supabase
      .from('appointments')
      .select('id')
      .eq('barber_id', selectedBarber.id)
      .eq('appointment_date', input.date)
      .eq('appointment_time', input.time)
      .neq('status', 'cancelada')
      .maybeSingle();

    if (checkError) {
      throw new BookingError('Não foi possível verificar a disponibilidade do horário.', 500, 'DB_ERROR');
    }

    if (existing) {
      throw new BookingError(
        `O horário ${input.time} já está ocupado para ${selectedBarber.name}. Escolha outra hora ou outro barbeiro.`,
        409,
        'SLOT_CONFLICT'
      );
    }

    const { data: inserted, error: insertError } = await supabase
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
        status: 'confirmada',
        notes: notes ?? null,
      })
      .select('id, reference_code, created_at')
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        throw new BookingError(
          `O horário ${input.time} já foi reservado para ${selectedBarber.name}. Escolha outra hora ou outro barbeiro.`,
          409,
          'SLOT_CONFLICT'
        );
      }
      throw new BookingError('Erro ao gravar a marcação na base de dados.', 500, 'DB_INSERT_ERROR');
    }

    return {
      id: inserted.id,
      referenceCode: inserted.reference_code,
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
      status: 'confirmada',
      notes,
      createdAt: inserted.created_at,
      mode: 'supabase',
    };
  }

  // Modo demonstração: mantém validação estrita contra marcação duplicada no mesmo barbeiro/horário
  const store = getDemoStore();
  const conflict = store.some(
    (item) =>
      item.barbershopSlug === slug &&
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
    status: 'confirmada',
    notes,
    createdAt: new Date().toISOString(),
    mode: 'demo',
  };

  store.push(record);
  return record;
}
