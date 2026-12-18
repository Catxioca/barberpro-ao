import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { BUSINESS_HOURS, DEFAULT_BARBERS, DEFAULT_SERVICES } from './constants';
import {
  formatSlugToBarbershopName,
  getLuandaNow,
  normalizeSlug,
  normalizeWorkingDays,
} from './format';
import type {
  AppointmentRecord,
  AppointmentStatus,
  Barber,
  BarberService,
  PaymentChannel,
  PaymentMethod,
  PaymentStatus,
} from '@/types/booking';
import type { BarberBlock, CashEntry } from '@/types/management';

const DEMO_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function cookieKeyForSlug(prefix: string, rawSlug: string): string {
  const safe = normalizeSlug(rawSlug).replace(/[^a-z0-9]/g, '').slice(0, 24) || 'default';
  return `bp_d_${prefix}_${safe}`;
}

export interface DemoBarbershopConfig {
  name: string;
  tagline: string;
  whatsapp: string;
  city: string;
  neighborhood: string;
  openingHour: number;
  closingHour: number;
  workingDays: number[];
  logoUrl: string | null;
}

export interface DemoBarberRecord extends Barber {
  phone: string;
  photoUrl: string | null;
  active: boolean;
}

export interface DemoStoreSnapshot {
  config: DemoBarbershopConfig;
  services: BarberService[];
  barbers: DemoBarberRecord[];
  appointments: AppointmentRecord[];
  blocks: BarberBlock[];
  cashEntries: CashEntry[];
}

interface DemoAppointmentDelta {
  updates: Record<
    string,
    {
      status: AppointmentStatus;
      paymentMethod?: PaymentMethod | null;
      paymentStatus?: PaymentStatus;
      paymentChannel?: PaymentChannel;
      paymentReference?: string | null;
      completedAt?: string | null;
    }
  >;
  added: AppointmentRecord[];
}

function shiftIsoDate(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d) + deltaDays * 24 * 60 * 60 * 1000;
  const target = new Date(utc);
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(
    target.getUTCDate()
  ).padStart(2, '0')}`;
}

function getDefaultConfigForSlug(
  slug: string,
  overrides?: Partial<DemoBarbershopConfig>
): DemoBarbershopConfig {
  const isElite = slug === 'elite-luanda';
  return {
    name: overrides?.name ?? (isElite ? 'Barbearia Elite Luanda' : formatSlugToBarbershopName(slug)),
    tagline:
      overrides?.tagline ??
      (isElite
        ? 'Tradição, precisão e elegância masculina em Luanda'
        : 'Barbearia Premium em Angola · Atendimento por Marcação'),
    whatsapp: overrides?.whatsapp ?? '+244 923 456 789',
    city: overrides?.city ?? 'Luanda',
    neighborhood: overrides?.neighborhood ?? (isElite ? 'Talatona' : 'Centro'),
    openingHour: overrides?.openingHour ?? BUSINESS_HOURS.openingHour,
    closingHour: overrides?.closingHour ?? BUSINESS_HOURS.closingHour,
    workingDays: normalizeWorkingDays(overrides?.workingDays ?? [0, 1, 2, 3, 4, 5, 6]),
    logoUrl: overrides?.logoUrl ?? null,
  };
}

function getDefaultDemoBarbersForSlug(
  barbershopId: string,
  slug: string,
  ownerFallback?: { name: string; phone: string; email?: string }
): DemoBarberRecord[] {
  if (slug === 'elite-luanda') {
    const phones = ['+244 923 456 701', '+244 923 456 702', '+244 923 456 703'];
    const emails = ['mateus@barberpro.ao', 'helio@barberpro.ao', 'edson@barberpro.ao'];
    return DEFAULT_BARBERS.map((barber, index) => ({
      ...barber,
      barbershopId,
      phone: phones[index] ?? '+244 923 456 700',
      photoUrl: null,
      email: emails[index] ?? null,
      active: true,
    }));
  }

  if (ownerFallback) {
    const initials = ownerFallback.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] ?? '')
      .join('')
      .toUpperCase() || 'BP';

    return [
      {
        id: `${slug}-barber-1`,
        barbershopId,
        name: ownerFallback.name,
        specialty: 'Corte Clássico & Degradê',
        experienceYears: 5,
        avatarInitials: initials,
        phone: ownerFallback.phone,
        photoUrl: null,
        email: ownerFallback.email ?? null,
        active: true,
      },
    ];
  }

  return DEFAULT_BARBERS.map((barber, index) => ({
    ...barber,
    id: `${slug}-barber-${index + 1}`,
    barbershopId,
    phone: `+244 923 456 70${index + 1}`,
    photoUrl: null,
    email: null,
    active: true,
  }));
}

function getDefaultDemoServicesForSlug(barbershopId: string, slug: string): BarberService[] {
  return DEFAULT_SERVICES.map((service, index) => ({
    ...service,
    id: slug === 'elite-luanda' ? service.id : `${slug}-svc-${index + 1}`,
    barbershopId,
    active: true,
  }));
}

function getSeedDemoAppointments(barbershopSlug: string): AppointmentRecord[] {
  if (barbershopSlug !== 'elite-luanda') {
    return [];
  }

  const today = getLuandaNow().date;
  const tomorrow = shiftIsoDate(today, 1);
  const nowIso = new Date().toISOString();

  const makeAppt = (
    id: string,
    code: string,
    date: string,
    time: string,
    serviceIndex: number,
    barberIndex: number,
    customerName: string,
    customerPhone: string,
    status: AppointmentStatus,
    paymentMethod: PaymentMethod | null = null,
    paymentStatus: PaymentStatus = 'pago_no_local',
    paymentChannel: PaymentChannel = 'local',
    paymentReference: string | null = null
  ): AppointmentRecord => {
    const svc = DEFAULT_SERVICES[serviceIndex];
    const brb = DEFAULT_BARBERS[barberIndex];
    return {
      id,
      referenceCode: code,
      barbershopSlug,
      barbershopName: 'Barbearia Elite Luanda',
      serviceId: svc.id,
      serviceName: svc.name,
      priceKz: svc.priceKz,
      barberId: brb.id,
      barberName: brb.name,
      date,
      time,
      customerName,
      customerPhone,
      status,
      paymentMethod,
      paymentStatus,
      paymentChannel,
      paymentReference,
      createdAt: nowIso,
      completedAt: status === 'concluida' ? nowIso : null,
      mode: 'demo',
    };
  };

  return [
    makeAppt(
      'demo-appt-1',
      'BP-LU0101',
      today,
      '09:00',
      1,
      0,
      'Paulo Mendes',
      '+244 923 111 222',
      'concluida',
      'multicaixa_express',
      'pago',
      'online',
      'MCX-TEST-LU0101'
    ),
    makeAppt(
      'demo-appt-2',
      'BP-LU0102',
      today,
      '10:30',
      0,
      1,
      'Daniel Baptista',
      '+244 924 333 444',
      'confirmada',
      null,
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-appt-3',
      'BP-LU0103',
      today,
      '14:00',
      3,
      0,
      'Ricardo Tavares',
      '+244 925 555 666',
      'pendente',
      null,
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-appt-4',
      'BP-LU0104',
      today,
      '16:00',
      2,
      2,
      'Fábio Kiala',
      '+244 926 777 888',
      'pendente',
      null,
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-tmrw-1',
      'BP-LU0201',
      tomorrow,
      '09:30',
      1,
      0,
      'Nelson Gaspar',
      '+244 923 901 111',
      'confirmada',
      'multicaixa_express',
      'pago',
      'online',
      'MCX-TEST-LU0201'
    ),
    makeAppt(
      'demo-tmrw-2',
      'BP-LU0202',
      tomorrow,
      '11:00',
      0,
      1,
      'Bruno Tchissola',
      '+244 924 902 222',
      'pendente',
      null,
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-tmrw-3',
      'BP-LU0203',
      tomorrow,
      '15:30',
      3,
      2,
      'Adilson Costa',
      '+244 925 903 333',
      'confirmada',
      null,
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-hist-1',
      'BP-LU0091',
      shiftIsoDate(today, -1),
      '10:00',
      1,
      0,
      'Paulo Mendes',
      '+244 923 111 222',
      'concluida',
      'dinheiro',
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-hist-2',
      'BP-LU0092',
      shiftIsoDate(today, -1),
      '15:00',
      0,
      1,
      'Wilson António',
      '+244 927 201 301',
      'concluida',
      'tpa',
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-hist-3',
      'BP-LU0093',
      shiftIsoDate(today, -2),
      '11:30',
      3,
      1,
      'Daniel Baptista',
      '+244 924 333 444',
      'concluida',
      'multicaixa_express',
      'pago',
      'online',
      'MCX-TEST-LU0093'
    ),
    makeAppt(
      'demo-hist-4',
      'BP-LU0094',
      shiftIsoDate(today, -3),
      '17:00',
      1,
      2,
      'Wilson António',
      '+244 927 201 301',
      'concluida',
      'dinheiro',
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-hist-5',
      'BP-LU0095',
      shiftIsoDate(today, -5),
      '09:30',
      0,
      0,
      'Ricardo Tavares',
      '+244 925 555 666',
      'concluida',
      'tpa',
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-hist-6',
      'BP-LU0096',
      shiftIsoDate(today, -6),
      '14:30',
      1,
      0,
      'Paulo Mendes',
      '+244 923 111 222',
      'concluida',
      'multicaixa_express',
      'pago',
      'online',
      'MCX-TEST-LU0096'
    ),
    makeAppt(
      'demo-hist-7',
      'BP-LU0097',
      shiftIsoDate(today, -12),
      '16:30',
      2,
      2,
      'Fábio Kiala',
      '+244 926 777 888',
      'concluida',
      'dinheiro',
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-inactive-1',
      'BP-LU0051',
      shiftIsoDate(today, -24),
      '11:00',
      1,
      0,
      'Kelson Mateus',
      '+244 923 810 101',
      'concluida',
      'dinheiro',
      'pago_no_local',
      'local'
    ),
    makeAppt(
      'demo-inactive-2',
      'BP-LU0052',
      shiftIsoDate(today, -31),
      '15:30',
      0,
      1,
      'Mauro Fonseca',
      '+244 924 820 202',
      'concluida',
      'multicaixa_express',
      'pago',
      'online',
      'MCX-TEST-LU0052'
    ),
    makeAppt(
      'demo-inactive-3',
      'BP-LU0053',
      shiftIsoDate(today, -42),
      '18:00',
      3,
      2,
      'Dário Sebastião',
      '+244 925 830 303',
      'concluida',
      'tpa',
      'pago_no_local',
      'local'
    ),
  ];
}

function buildCashFromAppointments(
  barbershopId: string,
  appointments: AppointmentRecord[]
): CashEntry[] {
  return appointments
    .filter(
      (appt) =>
        appt.status === 'concluida' ||
        (appt.paymentStatus === 'pago' &&
          appt.paymentChannel === 'online' &&
          appt.status !== 'cancelada')
    )
    .map((appt) => ({
      id: `cash-${appt.id}`,
      barbershopId,
      appointmentId: appt.id,
      barberId: appt.barberId,
      barberName: appt.barberName,
      customerName: appt.customerName,
      serviceName: appt.serviceName,
      description: `${appt.serviceName} — ${appt.customerName}`,
      amountKz: appt.priceKz,
      paymentMethod: appt.paymentMethod ?? 'dinheiro',
      paymentChannel: appt.paymentChannel ?? 'local',
      entryDate: appt.date,
      entryTime: appt.time,
      createdAt: appt.completedAt ?? appt.createdAt,
    }));
}

interface GlobalDemoStateHolder {
  __barberproDemoBySlug?: Record<string, DemoStoreSnapshot>;
}

function getDemoMemoryMap(): Record<string, DemoStoreSnapshot> {
  const holder = globalThis as unknown as GlobalDemoStateHolder;
  if (!holder.__barberproDemoBySlug) {
    holder.__barberproDemoBySlug = {};
  }
  return holder.__barberproDemoBySlug;
}

function getOrCreateDemoMemory(
  barbershopId: string,
  rawSlug: string,
  seedHints?: {
    config?: Partial<DemoBarbershopConfig>;
    owner?: { name: string; phone: string; email?: string };
  }
): DemoStoreSnapshot {
  const slug = normalizeSlug(rawSlug);
  const map = getDemoMemoryMap();
  if (!map[slug]) {
    const seedAppointments = getSeedDemoAppointments(slug);
    map[slug] = {
      config: getDefaultConfigForSlug(slug, seedHints?.config),
      services: getDefaultDemoServicesForSlug(barbershopId, slug),
      barbers: getDefaultDemoBarbersForSlug(barbershopId, slug, seedHints?.owner),
      appointments: seedAppointments,
      blocks: [],
      cashEntries: buildCashFromAppointments(barbershopId, seedAppointments),
    };
  }
  return map[slug];
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLength));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function parseJsonCookie<T>(name: string): T | null {
  try {
    const raw = cookies().get(name)?.value;
    if (!raw) return null;
    if (raw.startsWith('b64:')) {
      return JSON.parse(fromBase64Url(raw.slice(4))) as T;
    }
    return JSON.parse(decodeURIComponent(raw)) as T;
  } catch {
    return null;
  }
}

function applyDeltaToAppointments(
  base: AppointmentRecord[],
  delta: DemoAppointmentDelta | null
): AppointmentRecord[] {
  if (!delta) return base;

  const merged = base.map((item) => {
    const patch = delta.updates[item.id];
    if (!patch) return item;
    return {
      ...item,
      status: patch.status,
      paymentMethod: patch.paymentMethod ?? item.paymentMethod ?? null,
      paymentStatus: patch.paymentStatus ?? item.paymentStatus,
      paymentChannel: patch.paymentChannel ?? item.paymentChannel,
      paymentReference: patch.paymentReference ?? item.paymentReference ?? null,
      completedAt: patch.completedAt ?? item.completedAt ?? null,
    };
  });

  const existingIds = new Set(merged.map((m) => m.id));
  for (const added of delta.added) {
    const patch = delta.updates[added.id];
    const finalAdded = patch
      ? {
          ...added,
          status: patch.status,
          paymentMethod: patch.paymentMethod ?? added.paymentMethod ?? null,
          paymentStatus: patch.paymentStatus ?? added.paymentStatus,
          paymentChannel: patch.paymentChannel ?? added.paymentChannel,
          paymentReference: patch.paymentReference ?? added.paymentReference ?? null,
          completedAt: patch.completedAt ?? added.completedAt ?? null,
        }
      : added;
    if (!existingIds.has(finalAdded.id)) {
      merged.push(finalAdded);
      existingIds.add(finalAdded.id);
    }
  }

  return merged;
}

function computeDeltaFromAppointments(
  seed: AppointmentRecord[],
  current: AppointmentRecord[]
): DemoAppointmentDelta {
  const seedMap = new Map(seed.map((item) => [item.id, item]));
  const updates: DemoAppointmentDelta['updates'] = {};
  const added: AppointmentRecord[] = [];

  for (const item of current) {
    const original = seedMap.get(item.id);
    if (!original) {
      added.push(item);
    } else if (
      original.status !== item.status ||
      original.paymentMethod !== item.paymentMethod ||
      original.paymentStatus !== item.paymentStatus ||
      original.paymentChannel !== item.paymentChannel
    ) {
      updates[item.id] = {
        status: item.status,
        paymentMethod: item.paymentMethod ?? null,
        paymentStatus: item.paymentStatus,
        paymentChannel: item.paymentChannel,
        paymentReference: item.paymentReference ?? null,
        completedAt: item.completedAt ?? null,
      };
    }
  }

  return { updates, added: added.slice(-8) };
}

export function initializeDemoBarbershopStore(
  barbershopId: string,
  rawSlug: string,
  config: Partial<DemoBarbershopConfig>,
  owner: { name: string; phone: string; email?: string }
): DemoStoreSnapshot {
  const slug = normalizeSlug(rawSlug);
  const map = getDemoMemoryMap();
  const snapshot: DemoStoreSnapshot = {
    config: getDefaultConfigForSlug(slug, config),
    services: getDefaultDemoServicesForSlug(barbershopId, slug),
    barbers: getDefaultDemoBarbersForSlug(barbershopId, slug, owner),
    appointments: [],
    blocks: [],
    cashEntries: [],
  };
  map[slug] = snapshot;
  return snapshot;
}

export function readDemoSnapshot(
  barbershopId: string = 'demo-elite-luanda',
  rawSlug: string = 'elite-luanda',
  seedHints?: {
    config?: Partial<DemoBarbershopConfig>;
    owner?: { name: string; phone: string; email?: string };
  }
): DemoStoreSnapshot {
  const slug = normalizeSlug(rawSlug);
  const mem = getOrCreateDemoMemory(barbershopId, slug, seedHints);
  const seedAppointments = getSeedDemoAppointments(slug);

  const cookieConfig = parseJsonCookie<DemoBarbershopConfig>(cookieKeyForSlug('cfg', slug));
  const cookieServices = parseJsonCookie<BarberService[]>(cookieKeyForSlug('svc', slug));
  const cookieBarbers = parseJsonCookie<DemoBarberRecord[]>(cookieKeyForSlug('brb', slug));
  const cookieDelta = parseJsonCookie<DemoAppointmentDelta>(cookieKeyForSlug('apt', slug));
  const cookieBlocks = parseJsonCookie<BarberBlock[]>(cookieKeyForSlug('blk', slug));

  const appointments = cookieDelta
    ? applyDeltaToAppointments(seedAppointments, cookieDelta)
    : mem.appointments;

  const cashEntries = buildCashFromAppointments(barbershopId, appointments);

  return {
    config: cookieConfig
      ? {
          ...mem.config,
          ...cookieConfig,
          workingDays: normalizeWorkingDays(cookieConfig.workingDays),
        }
      : mem.config,
    services: cookieServices ?? mem.services,
    barbers: cookieBarbers ?? mem.barbers,
    appointments,
    blocks: cookieBlocks ?? mem.blocks,
    cashEntries,
  };
}

export function updateDemoMemory(
  partial: Partial<DemoStoreSnapshot>,
  rawSlug: string = 'elite-luanda'
): void {
  const slug = normalizeSlug(rawSlug);
  const mem = getOrCreateDemoMemory(`demo-${slug}`, slug);
  if (partial.config) mem.config = partial.config;
  if (partial.services) mem.services = partial.services;
  if (partial.barbers) mem.barbers = partial.barbers;
  if (partial.appointments) {
    mem.appointments = partial.appointments;
    mem.cashEntries = buildCashFromAppointments(`demo-${slug}`, partial.appointments);
  }
  if (partial.blocks) mem.blocks = partial.blocks;
  if (partial.cashEntries) mem.cashEntries = partial.cashEntries;
}

function writeCookieSafe(response: NextResponse, name: string, value: unknown): void {
  const encoded = `b64:${toBase64Url(JSON.stringify(value))}`;
  if (encoded.length <= 3900) {
    response.cookies.set(name, encoded, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: DEMO_COOKIE_MAX_AGE,
    });
  }
}

export function persistDemoCookies(
  response: NextResponse,
  partial: Partial<DemoStoreSnapshot>,
  rawSlug: string = 'elite-luanda'
): void {
  const slug = normalizeSlug(rawSlug);
  updateDemoMemory(partial, slug);

  if (partial.config) {
    writeCookieSafe(response, cookieKeyForSlug('cfg', slug), partial.config);
  }
  if (partial.services) {
    writeCookieSafe(response, cookieKeyForSlug('svc', slug), partial.services);
  }
  if (partial.barbers) {
    writeCookieSafe(response, cookieKeyForSlug('brb', slug), partial.barbers);
  }
  if (partial.appointments) {
    const seed = getSeedDemoAppointments(slug);
    const delta = computeDeltaFromAppointments(seed, partial.appointments);
    writeCookieSafe(response, cookieKeyForSlug('apt', slug), delta);
  }
  if (partial.blocks) {
    writeCookieSafe(response, cookieKeyForSlug('blk', slug), partial.blocks.slice(-30));
  }
}
