import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { DEFAULT_BARBERS, DEFAULT_SERVICES } from './constants';
import { getLuandaNow } from './format';
import type { AppointmentRecord, Barber, BarberService } from '@/types/booking';
import type { BarberBlock, CashEntry } from '@/types/management';

export const DEMO_COOKIES = {
  services: 'bp_demo_services',
  barbers: 'bp_demo_barbers',
  appointments: 'bp_demo_appts',
  blocks: 'bp_demo_blocks',
  cash: 'bp_demo_cash',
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
  const nowIso = new Date().toISOString();

  return [
    {
      id: 'demo-appt-1',
      referenceCode: 'BP-LU0101',
      barbershopSlug,
      barbershopName: 'Barbearia Elite Luanda',
      serviceId: '22222222-2222-4222-8222-222222222202',
      serviceName: 'Corte + Barba',
      priceKz: 5000,
      barberId: '33333333-3333-4333-8333-333333333301',
      barberName: 'Mestre Mateus',
      date: today,
      time: '09:00',
      customerName: 'Paulo Mendes',
      customerPhone: '+244 923 111 222',
      status: 'concluida',
      createdAt: nowIso,
      completedAt: nowIso,
      mode: 'demo',
    },
    {
      id: 'demo-appt-2',
      referenceCode: 'BP-LU0102',
      barbershopSlug,
      barbershopName: 'Barbearia Elite Luanda',
      serviceId: '22222222-2222-4222-8222-222222222201',
      serviceName: 'Corte Simples',
      priceKz: 3000,
      barberId: '33333333-3333-4333-8333-333333333302',
      barberName: 'Hélio Kiala',
      date: today,
      time: '10:30',
      customerName: 'Daniel Baptista',
      customerPhone: '+244 924 333 444',
      status: 'confirmada',
      createdAt: nowIso,
      mode: 'demo',
    },
    {
      id: 'demo-appt-3',
      referenceCode: 'BP-LU0103',
      barbershopSlug,
      barbershopName: 'Barbearia Elite Luanda',
      serviceId: '22222222-2222-4222-8222-222222222204',
      serviceName: 'Pintura',
      priceKz: 7000,
      barberId: '33333333-3333-4333-8333-333333333301',
      barberName: 'Mestre Mateus',
      date: today,
      time: '14:00',
      customerName: 'Ricardo Tavares',
      customerPhone: '+244 925 555 666',
      status: 'pendente',
      createdAt: nowIso,
      mode: 'demo',
    },
    {
      id: 'demo-appt-4',
      referenceCode: 'BP-LU0104',
      barbershopSlug,
      barbershopName: 'Barbearia Elite Luanda',
      serviceId: '22222222-2222-4222-8222-222222222203',
      serviceName: 'Barba',
      priceKz: 2500,
      barberId: '33333333-3333-4333-8333-333333333303',
      barberName: 'Edson Domingos',
      date: today,
      time: '16:00',
      customerName: 'Fábio Kiala',
      customerPhone: '+244 926 777 888',
      status: 'pendente',
      createdAt: nowIso,
      mode: 'demo',
    },
  ];
}

function getSeedDemoCash(barbershopId: string): CashEntry[] {
  const today = getLuandaNow().date;
  const nowIso = new Date().toISOString();
  const [year, month] = today.split('-');
  const earlierThisMonth = `${year}-${month}-01`;

  return [
    {
      id: 'demo-cash-1',
      barbershopId,
      appointmentId: 'demo-appt-1',
      barberId: '33333333-3333-4333-8333-333333333301',
      description: 'Corte + Barba — Paulo Mendes',
      amountKz: 5000,
      entryDate: today,
      createdAt: nowIso,
    },
    {
      id: 'demo-cash-month-1',
      barbershopId,
      appointmentId: null,
      barberId: '33333333-3333-4333-8333-333333333301',
      description: 'Atendimentos anteriores do mês',
      amountKz: 45000,
      entryDate: earlierThisMonth,
      createdAt: nowIso,
    },
    {
      id: 'demo-cash-month-2',
      barbershopId,
      appointmentId: null,
      barberId: '33333333-3333-4333-8333-333333333302',
      description: 'Atendimentos anteriores do mês',
      amountKz: 32000,
      entryDate: earlierThisMonth,
      createdAt: nowIso,
    },
    {
      id: 'demo-cash-month-3',
      barbershopId,
      appointmentId: null,
      barberId: '33333333-3333-4333-8333-333333333303',
      description: 'Atendimentos anteriores do mês',
      amountKz: 24500,
      entryDate: earlierThisMonth,
      createdAt: nowIso,
    },
  ];
}

interface GlobalDemoStateHolder {
  __barberproDemoSnapshot?: DemoStoreSnapshot;
}

function getGlobalDemoMemory(barbershopId: string, barbershopSlug: string): DemoStoreSnapshot {
  const holder = globalThis as unknown as GlobalDemoStateHolder;
  if (!holder.__barberproDemoSnapshot) {
    holder.__barberproDemoSnapshot = {
      services: getDefaultDemoServices(barbershopId),
      barbers: getDefaultDemoBarbers(barbershopId),
      appointments: getSeedDemoAppointments(barbershopSlug),
      blocks: [],
      cashEntries: getSeedDemoCash(barbershopId),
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

export function readDemoSnapshot(
  barbershopId: string = 'demo-elite-luanda',
  barbershopSlug: string = 'elite-luanda'
): DemoStoreSnapshot {
  const mem = getGlobalDemoMemory(barbershopId, barbershopSlug);

  const cookieServices = parseJsonCookie<BarberService[]>(DEMO_COOKIES.services);
  const cookieBarbers = parseJsonCookie<DemoBarberRecord[]>(DEMO_COOKIES.barbers);
  const cookieAppointments = parseJsonCookie<AppointmentRecord[]>(DEMO_COOKIES.appointments);
  const cookieBlocks = parseJsonCookie<BarberBlock[]>(DEMO_COOKIES.blocks);
  const cookieCash = parseJsonCookie<CashEntry[]>(DEMO_COOKIES.cash);

  return {
    services: cookieServices ?? mem.services,
    barbers: cookieBarbers ?? mem.barbers,
    appointments: cookieAppointments ?? mem.appointments,
    blocks: cookieBlocks ?? mem.blocks,
    cashEntries: cookieCash ?? mem.cashEntries,
  };
}

export function updateDemoMemory(partial: Partial<DemoStoreSnapshot>): void {
  const mem = getGlobalDemoMemory('demo-elite-luanda', 'elite-luanda');
  if (partial.services) mem.services = partial.services;
  if (partial.barbers) mem.barbers = partial.barbers;
  if (partial.appointments) mem.appointments = partial.appointments;
  if (partial.blocks) mem.blocks = partial.blocks;
  if (partial.cashEntries) mem.cashEntries = partial.cashEntries;
}

function writeCookieSafe(response: NextResponse, name: string, value: unknown): void {
  const serialized = encodeURIComponent(JSON.stringify(value));
  // Mantém cookies abaixo de 3.8KB para compatibilidade total em todos os browsers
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
    writeCookieSafe(response, DEMO_COOKIES.appointments, partial.appointments.slice(-16));
  }
  if (partial.blocks) writeCookieSafe(response, DEMO_COOKIES.blocks, partial.blocks.slice(-30));
  if (partial.cashEntries) {
    writeCookieSafe(response, DEMO_COOKIES.cash, partial.cashEntries.slice(-20));
  }
}
