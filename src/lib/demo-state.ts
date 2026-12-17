import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { DEFAULT_BARBERS, DEFAULT_SERVICES } from './constants';
import { getLuandaNow } from './format';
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

export const DEMO_COOKIES = {
  services: 'bp_demo_services',
  barbers: 'bp_demo_barbers',
  apptDelta: 'bp_demo_appt_delta',
  blocks: 'bp_demo_blocks',
} as const;

const DEMO_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export interface DemoBarberRecord extends Barber {
  phone: string;
  photoUrl: string | null;
  active: boolean;
}

export interface DemoStoreSnapshot {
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

function getDefaultDemoBarbers(barbershopId: string): DemoBarberRecord[] {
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

function getDefaultDemoServices(barbershopId: string): BarberService[] {
  return DEFAULT_SERVICES.map((service) => ({
    ...service,
    barbershopId,
    active: true,
  }));
}

function getSeedDemoAppointments(barbershopSlug: string): AppointmentRecord[] {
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
    // Marcações de HOJE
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

    // Marcações de AMANHÃ (para Lembretes WhatsApp /lembretes)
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

    // Histórico recente (últimos 7-30 dias)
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

    // 3 clientes sumidos (> 21 dias sem cortar)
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
  __barberproDemoSnapshot?: DemoStoreSnapshot;
}

function getGlobalDemoMemory(barbershopId: string, barbershopSlug: string): DemoStoreSnapshot {
  const holder = globalThis as unknown as GlobalDemoStateHolder;
  if (!holder.__barberproDemoSnapshot) {
    const seedAppointments = getSeedDemoAppointments(barbershopSlug);
    holder.__barberproDemoSnapshot = {
      services: getDefaultDemoServices(barbershopId),
      barbers: getDefaultDemoBarbers(barbershopId),
      appointments: seedAppointments,
      blocks: [],
      cashEntries: buildCashFromAppointments(barbershopId, seedAppointments),
    };
  }
  return holder.__barberproDemoSnapshot;
}

function parseJsonCookie<T>(name: string): T | null {
  try {
    const raw = cookies().get(name)?.value;
    if (!raw) return null;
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

export function readDemoSnapshot(
  barbershopId: string = 'demo-elite-luanda',
  barbershopSlug: string = 'elite-luanda'
): DemoStoreSnapshot {
  const mem = getGlobalDemoMemory(barbershopId, barbershopSlug);
  const seedAppointments = getSeedDemoAppointments(barbershopSlug);

  const cookieServices = parseJsonCookie<BarberService[]>(DEMO_COOKIES.services);
  const cookieBarbers = parseJsonCookie<DemoBarberRecord[]>(DEMO_COOKIES.barbers);
  const cookieDelta = parseJsonCookie<DemoAppointmentDelta>(DEMO_COOKIES.apptDelta);
  const cookieBlocks = parseJsonCookie<BarberBlock[]>(DEMO_COOKIES.blocks);

  const appointments = cookieDelta
    ? applyDeltaToAppointments(seedAppointments, cookieDelta)
    : mem.appointments;

  const cashEntries = buildCashFromAppointments(barbershopId, appointments);

  return {
    services: cookieServices ?? mem.services,
    barbers: cookieBarbers ?? mem.barbers,
    appointments,
    blocks: cookieBlocks ?? mem.blocks,
    cashEntries,
  };
}

export function updateDemoMemory(partial: Partial<DemoStoreSnapshot>): void {
  const mem = getGlobalDemoMemory('demo-elite-luanda', 'elite-luanda');
  if (partial.services) mem.services = partial.services;
  if (partial.barbers) mem.barbers = partial.barbers;
  if (partial.appointments) {
    mem.appointments = partial.appointments;
    mem.cashEntries = buildCashFromAppointments('demo-elite-luanda', partial.appointments);
  }
  if (partial.blocks) mem.blocks = partial.blocks;
  if (partial.cashEntries) mem.cashEntries = partial.cashEntries;
}

function writeCookieSafe(response: NextResponse, name: string, value: unknown): void {
  const serialized = encodeURIComponent(JSON.stringify(value));
  if (serialized.length <= 3800) {
    response.cookies.set(name, serialized, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: DEMO_COOKIE_MAX_AGE,
    });
  }
}

export function persistDemoCookies(
  response: NextResponse,
  partial: Partial<DemoStoreSnapshot>
): void {
  updateDemoMemory(partial);
  if (partial.services) writeCookieSafe(response, DEMO_COOKIES.services, partial.services);
  if (partial.barbers) writeCookieSafe(response, DEMO_COOKIES.barbers, partial.barbers);
  if (partial.appointments) {
    const seed = getSeedDemoAppointments('elite-luanda');
    const delta = computeDeltaFromAppointments(seed, partial.appointments);
    writeCookieSafe(response, DEMO_COOKIES.apptDelta, delta);
  }
  if (partial.blocks) writeCookieSafe(response, DEMO_COOKIES.blocks, partial.blocks.slice(-30));
}
