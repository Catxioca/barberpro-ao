import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { BookingError } from './booking-repository';
import { DEFAULT_BARBERS, DEFAULT_SERVICES } from './constants';
import {
  initializeDemoBarbershopStore,
  readDemoSnapshot,
  type DemoStoreSnapshot,
} from './demo-state';
import {
  getLuandaNow,
  isValidAngolaPhone,
  normalizeAngolaPhone,
  normalizeSlug,
} from './format';
import { getPlanByCode, normalizePlanCode, type PlanCode } from './plans';
import { getAuthenticatedSupabaseClient, getSupabaseClient, isSupabaseConfigured } from './supabase';
import type {
  BarbershopStatus,
  PlatformBarbershop,
  RegisterBarbershopInput,
  RegisterBarbershopResult,
  SuperAdminDashboardData,
  SuperAdminSession,
} from '@/types/platform';

export const DEMO_PLATFORM_COOKIES = {
  shopsDelta: 'bp_demo_shops_delta',
  owners: 'bp_demo_owners',
} as const;

const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export interface RegisteredDemoOwner {
  email: string;
  password: string;
  fullName: string;
  barbershopId: string;
  barbershopSlug: string;
  barbershopName: string;
}

interface DemoShopsDelta {
  updates: Record<string, { status?: BarbershopStatus; planCode?: PlanCode }>;
  added: PlatformBarbershop[];
}

function getSeedBarbershops(): PlatformBarbershop[] {
  return [
    {
      id: 'demo-elite-luanda',
      slug: 'elite-luanda',
      name: 'Barbearia Elite Luanda',
      ownerName: 'António Sebastião',
      ownerEmail: 'dono@barberpro.ao',
      phone: '+244 923 456 789',
      city: 'Luanda',
      planCode: 'basico',
      status: 'ativa',
      createdAt: '2026-10-12T09:00:00.000Z',
      appointmentsToday: 4,
      revenueTotalKz: 138500,
    },
    {
      id: 'demo-rei-da-navalha',
      slug: 'rei-da-navalha',
      name: 'Rei da Navalha',
      ownerName: 'Carlos Kiala',
      ownerEmail: 'carlos@reidanavalha.ao',
      phone: '+244 924 610 220',
      city: 'Talatona',
      planCode: 'pro',
      status: 'ativa',
      createdAt: '2026-11-04T11:30:00.000Z',
      appointmentsToday: 7,
      revenueTotalKz: 245000,
    },
    {
      id: 'demo-estudio-viana',
      slug: 'estudio-navalha-fina',
      name: 'Estúdio Navalha Fina',
      ownerName: 'Wilson Domingos',
      ownerEmail: 'wilson@navalhafina.ao',
      phone: '+244 925 710 330',
      city: 'Viana',
      planCode: 'premium',
      status: 'ativa',
      createdAt: '2026-11-22T14:15:00.000Z',
      appointmentsToday: 6,
      revenueTotalKz: 312000,
    },
  ];
}

interface GlobalPlatformHolder {
  __bpPlatformDelta?: DemoShopsDelta;
  __bpDemoOwners?: RegisteredDemoOwner[];
}

function getGlobalPlatformHolder(): GlobalPlatformHolder {
  const holder = globalThis as unknown as GlobalPlatformHolder;
  if (!holder.__bpPlatformDelta) {
    holder.__bpPlatformDelta = { updates: {}, added: [] };
  }
  if (!holder.__bpDemoOwners) {
    holder.__bpDemoOwners = [];
  }
  return holder;
}

function readJsonCookie<T>(name: string): T | null {
  try {
    const raw = cookies().get(name)?.value;
    if (!raw) return null;
    return JSON.parse(decodeURIComponent(raw)) as T;
  } catch {
    return null;
  }
}

function readDemoShopsDelta(): DemoShopsDelta {
  const fromCookie = readJsonCookie<DemoShopsDelta>(DEMO_PLATFORM_COOKIES.shopsDelta);
  if (fromCookie) return fromCookie;
  return getGlobalPlatformHolder().__bpPlatformDelta!;
}

export function readRegisteredDemoOwners(): RegisteredDemoOwner[] {
  const fromCookie = readJsonCookie<RegisteredDemoOwner[]>(DEMO_PLATFORM_COOKIES.owners);
  if (fromCookie) return fromCookie;
  return getGlobalPlatformHolder().__bpDemoOwners!;
}

export function persistPlatformCookies(
  response: NextResponse,
  options: { shopsDelta?: DemoShopsDelta; owners?: RegisteredDemoOwner[] }
): void {
  const holder = getGlobalPlatformHolder();
  if (options.shopsDelta) {
    holder.__bpPlatformDelta = options.shopsDelta;
    const serialized = encodeURIComponent(JSON.stringify(options.shopsDelta));
    if (serialized.length <= 3800) {
      response.cookies.set(DEMO_PLATFORM_COOKIES.shopsDelta, serialized, {
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
        maxAge: COOKIE_MAX_AGE,
      });
    }
  }
  if (options.owners) {
    holder.__bpDemoOwners = options.owners;
    const serialized = encodeURIComponent(JSON.stringify(options.owners.slice(-10)));
    if (serialized.length <= 3800) {
      response.cookies.set(DEMO_PLATFORM_COOKIES.owners, serialized, {
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
        maxAge: COOKIE_MAX_AGE,
      });
    }
  }
}

export function listDemoBarbershops(): PlatformBarbershop[] {
  const delta = readDemoShopsDelta();
  const base = getSeedBarbershops();
  const merged: PlatformBarbershop[] = base.map((shop) => {
    const patch = delta.updates[shop.id] ?? delta.updates[shop.slug];
    if (!patch) return shop;
    return {
      ...shop,
      status: patch.status ?? shop.status,
      planCode: patch.planCode ?? shop.planCode,
    };
  });

  const existingSlugs = new Set(merged.map((s) => s.slug));
  for (const added of delta.added) {
    const patch = delta.updates[added.id] ?? delta.updates[added.slug];
    const finalAdded: PlatformBarbershop = patch
      ? {
          ...added,
          status: patch.status ?? added.status,
          planCode: patch.planCode ?? added.planCode,
        }
      : added;
    if (!existingSlugs.has(finalAdded.slug)) {
      merged.unshift(finalAdded);
      existingSlugs.add(finalAdded.slug);
    }
  }

  return merged;
}

export async function getBarbershopPlatformInfo(
  slugOrId: string
): Promise<{ status: BarbershopStatus; planCode: PlanCode; shop: PlatformBarbershop | null }> {
  const normalized = normalizeSlug(slugOrId);
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { data } = await supabase
        .from('barbershops')
        .select('id, slug, name, owner_name, owner_email, phone, city, plan_code, status, created_at')
        .or(`slug.eq.${normalized},id.eq.${slugOrId}`)
        .maybeSingle();

      if (data) {
        const status: BarbershopStatus = data.status === 'bloqueada' ? 'bloqueada' : 'ativa';
        const planCode = normalizePlanCode(data.plan_code);
        return {
          status,
          planCode,
          shop: {
            id: data.id,
            slug: data.slug,
            name: data.name,
            ownerName: data.owner_name ?? 'Administrador',
            ownerEmail: data.owner_email ?? '',
            phone: data.phone ?? '+244 923 000 000',
            city: data.city ?? 'Luanda',
            planCode,
            status,
            createdAt: data.created_at,
          },
        };
      }
    } catch {
      // Fallback caso 005_fase5.sql ainda não tenha sido aplicada
    }
  }

  const demoShops = listDemoBarbershops();
  const found =
    demoShops.find((s) => s.slug === normalized || s.id === slugOrId) ?? null;

  return {
    status: found?.status ?? 'ativa',
    planCode: found?.planCode ?? 'basico',
    shop: found,
  };
}

export async function getSuperAdminDashboardData(
  session: SuperAdminSession
): Promise<SuperAdminDashboardData> {
  const today = getLuandaNow().date;
  const supabase =
    session.mode === 'supabase' && isSupabaseConfigured()
      ? getAuthenticatedSupabaseClient(session.accessToken) ?? getSupabaseClient()
      : null;

  if (supabase) {
    const [{ data: shopsRows }, { data: todayApptsRows }, { data: cashRows }] = await Promise.all([
      supabase
        .from('barbershops')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('appointments')
        .select('barbershop_id')
        .eq('appointment_date', today)
        .neq('status', 'cancelada'),
      supabase.from('cash_entries').select('barbershop_id, amount_kz'),
    ]);

    const todayByShop = new Map<string, number>();
    (todayApptsRows ?? []).forEach((r) => {
      todayByShop.set(r.barbershop_id, (todayByShop.get(r.barbershop_id) ?? 0) + 1);
    });

    const cashByShop = new Map<string, number>();
    (cashRows ?? []).forEach((r) => {
      cashByShop.set(r.barbershop_id, (cashByShop.get(r.barbershop_id) ?? 0) + (r.amount_kz ?? 0));
    });

    const barbershops: PlatformBarbershop[] = (shopsRows ?? []).map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      ownerName: row.owner_name ?? 'Administrador',
      ownerEmail: row.owner_email ?? '',
      phone: row.phone ?? '+244 923 000 000',
      city: row.city ?? 'Luanda',
      planCode: normalizePlanCode(row.plan_code),
      status: row.status === 'bloqueada' ? 'bloqueada' : 'ativa',
      createdAt: row.created_at,
      appointmentsToday: todayByShop.get(row.id) ?? 0,
      revenueTotalKz: cashByShop.get(row.id) ?? 0,
    }));

    const activeBarbershops = barbershops.filter((b) => b.status === 'ativa').length;
    const blockedBarbershops = barbershops.filter((b) => b.status === 'bloqueada').length;
    const subscriptionsRevenueKz = barbershops
      .filter((b) => b.status === 'ativa')
      .reduce((sum, b) => sum + getPlanByCode(b.planCode).priceKz, 0);
    const servicesRevenueKz = barbershops.reduce((sum, b) => sum + (b.revenueTotalKz ?? 0), 0);

    return {
      metrics: {
        totalBarbershops: barbershops.length,
        appointmentsTodayAll: (todayApptsRows ?? []).length,
        platformRevenueTotalKz: subscriptionsRevenueKz + servicesRevenueKz,
        activeBarbershops,
        blockedBarbershops,
      },
      barbershops,
      mode: 'supabase',
    };
  }

  // Modo demonstração
  const demoShops = listDemoBarbershops();
  const snapshot = readDemoSnapshot('demo-elite-luanda', 'elite-luanda');
  const eliteTodayCount = snapshot.appointments.filter(
    (a) => a.date === today && a.status !== 'cancelada'
  ).length;

  const barbershops = demoShops.map((shop) =>
    shop.slug === 'elite-luanda'
      ? { ...shop, appointmentsToday: eliteTodayCount }
      : shop
  );

  const activeBarbershops = barbershops.filter((b) => b.status === 'ativa').length;
  const blockedBarbershops = barbershops.filter((b) => b.status === 'bloqueada').length;
  const appointmentsTodayAll = barbershops.reduce(
    (sum, shop) => sum + (shop.appointmentsToday ?? 0),
    0
  );
  const subscriptionsRevenueKz = barbershops
    .filter((b) => b.status === 'ativa')
    .reduce((sum, shop) => sum + getPlanByCode(shop.planCode).priceKz, 0);
  const servicesRevenueKz = barbershops.reduce(
    (sum, shop) => sum + (shop.revenueTotalKz ?? 0),
    0
  );

  return {
    metrics: {
      totalBarbershops: barbershops.length,
      appointmentsTodayAll,
      platformRevenueTotalKz: subscriptionsRevenueKz + servicesRevenueKz,
      activeBarbershops,
      blockedBarbershops,
    },
    barbershops,
    mode: 'demo',
  };
}

export async function updateBarbershopPlatformSettings(
  session: SuperAdminSession,
  barbershopId: string,
  input: { status?: BarbershopStatus; planCode?: PlanCode }
): Promise<{
  barbershop: PlatformBarbershop;
  demoShopsDelta?: DemoShopsDelta;
}> {
  if (input.status && input.status !== 'ativa' && input.status !== 'bloqueada') {
    throw new BookingError('Estado inválido para barbearia.', 400, 'INVALID_STATUS');
  }
  if (input.planCode && !['basico', 'pro', 'premium'].includes(input.planCode)) {
    throw new BookingError('Plano inválido.', 400, 'INVALID_PLAN');
  }

  const supabase =
    session.mode === 'supabase' && isSupabaseConfigured()
      ? getAuthenticatedSupabaseClient(session.accessToken) ?? getSupabaseClient()
      : null;

  if (supabase) {
    const patch: Record<string, unknown> = {};
    if (input.status) patch.status = input.status;
    if (input.planCode) patch.plan_code = input.planCode;

    const { data, error } = await supabase
      .from('barbershops')
      .update(patch)
      .eq('id', barbershopId)
      .select('*')
      .single();

    if (error || !data) {
      throw new BookingError('Não foi possível actualizar a barbearia.', 500, 'DB_ERROR');
    }

    return {
      barbershop: {
        id: data.id,
        slug: data.slug,
        name: data.name,
        ownerName: data.owner_name ?? 'Administrador',
        ownerEmail: data.owner_email ?? '',
        phone: data.phone ?? '+244 923 000 000',
        city: data.city ?? 'Luanda',
        planCode: normalizePlanCode(data.plan_code),
        status: data.status === 'bloqueada' ? 'bloqueada' : 'ativa',
        createdAt: data.created_at,
      },
    };
  }

  const shops = listDemoBarbershops();
  const target = shops.find((s) => s.id === barbershopId || s.slug === barbershopId);
  if (!target) {
    throw new BookingError('Barbearia não encontrada.', 404, 'BARBERSHOP_NOT_FOUND');
  }

  const currentDelta = readDemoShopsDelta();
  const existingPatch = currentDelta.updates[target.id] ?? {};
  const nextPatch = {
    ...existingPatch,
    ...(input.status ? { status: input.status } : {}),
    ...(input.planCode ? { planCode: input.planCode } : {}),
  };

  const nextDelta: DemoShopsDelta = {
    updates: {
      ...currentDelta.updates,
      [target.id]: nextPatch,
      [target.slug]: nextPatch,
    },
    added: currentDelta.added,
  };

  const updated: PlatformBarbershop = {
    ...target,
    status: input.status ?? target.status,
    planCode: input.planCode ?? target.planCode,
  };

  return { barbershop: updated, demoShopsDelta: nextDelta };
}

export async function registerNewBarbershop(input: RegisterBarbershopInput): Promise<{
  result: RegisterBarbershopResult;
  demoShopsDelta?: DemoShopsDelta;
  demoOwners?: RegisteredDemoOwner[];
  demoInit?: { slug: string; snapshot: DemoStoreSnapshot };
}> {
  const barbershopName = input.barbershopName?.trim() ?? '';
  const ownerName = input.ownerName?.trim() ?? '';
  const email = input.email?.trim().toLowerCase() ?? '';
  const city = input.city?.trim() || 'Luanda';
  const password = input.password ?? '';
  const planCode = normalizePlanCode(input.planCode);

  if (barbershopName.length < 3) {
    throw new BookingError('Indique o nome da barbearia (mínimo 3 caracteres).', 400, 'INVALID_NAME');
  }
  if (ownerName.length < 2) {
    throw new BookingError('Indique o nome do dono da barbearia.', 400, 'INVALID_OWNER');
  }
  if (!isValidAngolaPhone(input.phone ?? '')) {
    throw new BookingError(
      'Indique um número de telemóvel angolano válido (ex: +244 923 456 789).',
      400,
      'INVALID_PHONE'
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BookingError('Indique um endereço de email válido.', 400, 'INVALID_EMAIL');
  }
  if (password.length < 6) {
    throw new BookingError('A palavra-passe deve ter pelo menos 6 caracteres.', 400, 'WEAK_PASSWORD');
  }

  const slug = normalizeSlug(barbershopName);
  const normalizedPhone = normalizeAngolaPhone(input.phone);
  const publicPath = `/barbearia/${slug}`;
  const publicUrl = `barberpro-ao.pages.dev${publicPath}`;
  const supabase = getSupabaseClient();

  if (supabase) {
    const { data: existingSlug } = await supabase
      .from('barbershops')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (existingSlug) {
      throw new BookingError(
        `Já existe uma barbearia registada com o endereço /barbearia/${slug}. Escolha outro nome.`,
        409,
        'SLUG_EXISTS'
      );
    }

    const { data: authSignUp, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: ownerName, role: 'dono' } },
    });

    if (authError || !authSignUp.user) {
      throw new BookingError(
        authError?.message || 'Não foi possível criar a conta de acesso.',
        400,
        'AUTH_SIGNUP_ERROR'
      );
    }

    const authedClient =
      getAuthenticatedSupabaseClient(authSignUp.session?.access_token) ?? supabase;

    const { data: shopRow, error: shopError } = await authedClient
      .from('barbershops')
      .insert({
        slug,
        name: barbershopName,
        tagline: `Barbearia Premium em ${city}`,
        address: `${city}, Angola`,
        phone: normalizedPhone,
        owner_name: ownerName,
        owner_email: email,
        city,
        plan_code: planCode,
        status: 'ativa',
        opening_hour: 8,
        closing_hour: 20,
        slot_interval_minutes: 30,
        active: true,
      })
      .select('*')
      .single();

    if (shopError || !shopRow) {
      throw new BookingError('Não foi possível criar a barbearia na base de dados.', 500, 'DB_ERROR');
    }

    // Cria perfil do Dono + os 4 serviços padrão + 1 barbeiro inicial (o próprio dono)
    await authedClient.from('user_profiles').insert({
      id: authSignUp.user.id,
      barbershop_id: shopRow.id,
      role: 'dono',
      full_name: ownerName,
      email,
    });

    await authedClient.from('services').insert(
      DEFAULT_SERVICES.map((svc) => ({
        barbershop_id: shopRow.id,
        name: svc.name,
        description: svc.description,
        price_kz: svc.priceKz,
        duration_minutes: svc.durationMinutes,
        sort_order: svc.sortOrder,
        active: true,
      }))
    );

    await authedClient.from('barbers').insert({
      barbershop_id: shopRow.id,
      name: ownerName,
      specialty: DEFAULT_BARBERS[0].specialty,
      experience_years: 5,
      avatar_initials: ownerName.slice(0, 2).toUpperCase(),
      phone: normalizedPhone,
      email,
      active: true,
    });

    const shop: PlatformBarbershop = {
      id: shopRow.id,
      slug,
      name: barbershopName,
      ownerName,
      ownerEmail: email,
      phone: normalizedPhone,
      city,
      planCode,
      status: 'ativa',
      createdAt: shopRow.created_at,
    };

    return {
      result: {
        barbershop: shop,
        publicUrl,
        publicPath,
        message: `Parabéns! A tua página é: ${publicUrl}`,
        servicesCreated: DEFAULT_SERVICES.length,
        mode: 'supabase',
      },
    };
  }

  // Modo demonstração
  const currentShops = listDemoBarbershops();
  if (currentShops.some((s) => s.slug === slug)) {
    throw new BookingError(
      `Já existe uma barbearia registada com o endereço /barbearia/${slug}. Escolha outro nome.`,
      409,
      'SLUG_EXISTS'
    );
  }

  const newShop: PlatformBarbershop = {
    id: `demo-${slug}`,
    slug,
    name: barbershopName,
    ownerName,
    ownerEmail: email,
    phone: normalizedPhone,
    city,
    planCode,
    status: 'ativa',
    createdAt: new Date().toISOString(),
    appointmentsToday: 0,
    revenueTotalKz: 0,
  };

  const currentDelta = readDemoShopsDelta();
  const nextDelta: DemoShopsDelta = {
    updates: currentDelta.updates,
    added: [newShop, ...currentDelta.added].slice(0, 8),
  };

  const currentOwners = readRegisteredDemoOwners();
  const nextOwners: RegisteredDemoOwner[] = [
    ...currentOwners.filter((o) => o.email !== email),
    {
      email,
      password,
      fullName: ownerName,
      barbershopId: newShop.id,
      barbershopSlug: slug,
      barbershopName,
    },
  ];

  const initSnapshot = initializeDemoBarbershopStore(
    newShop.id,
    slug,
    {
      name: barbershopName,
      tagline: `Barbearia Premium em ${city} · Atendimento por Marcação`,
      whatsapp: normalizedPhone,
      city,
      neighborhood: '',
      openingHour: 8,
      closingHour: 20,
      workingDays: [0, 1, 2, 3, 4, 5, 6],
      logoUrl: null,
    },
    {
      name: ownerName,
      phone: normalizedPhone,
      email,
    }
  );

  return {
    result: {
      barbershop: newShop,
      publicUrl,
      publicPath,
      message: `Parabéns! A tua página é: ${publicUrl}`,
      servicesCreated: DEFAULT_SERVICES.length,
      mode: 'demo',
    },
    demoShopsDelta: nextDelta,
    demoOwners: nextOwners,
    demoInit: { slug, snapshot: initSnapshot },
  };
}
