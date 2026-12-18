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
import {
  getAuthenticatedSupabaseClient,
  getSupabaseAdminClient,
  getSupabaseClient,
  getSupabaseEnvDiagnostics,
  isSupabaseConfigured,
} from './supabase';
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
      ? getSupabaseAdminClient() ??
        getAuthenticatedSupabaseClient(session.accessToken) ??
        getSupabaseClient()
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
      ? getSupabaseAdminClient() ??
        getAuthenticatedSupabaseClient(session.accessToken) ??
        getSupabaseClient()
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

function formatSupabaseStepError(
  step: string,
  table: string,
  error: { code?: string; message?: string; details?: string; hint?: string }
): BookingError {
  const pgCode = (error.code ?? '').trim();
  const rawDetails = [error.message, error.details, error.hint].filter(Boolean).join(' | ');
  const envDiag = getSupabaseEnvDiagnostics();

  console.error(`[api/register] Falha no passo "${step}" (tabela: ${table})`, {
    code: pgCode || 'TRANSPORT_ERROR',
    message: error.message,
    details: error.details,
    hint: error.hint,
    urlHost: envDiag.urlHost,
  });

  // Erro de transporte/rede (sem código Postgres -> fetch falhou antes de chegar ao Postgres)
  if (!pgCode) {
    const invalidUrlHint =
      envDiag.urlHost === 'INVALID_URL_FORMAT'
        ? ' NEXT_PUBLIC_SUPABASE_URL tem formato inválido (deve começar por https://).'
        : '';
    return new BookingError(
      `Falha de ligação ao Supabase no passo "${step}" (tabela "${table}"): ${
        error.message || 'erro de rede/transporte'
      }.${invalidUrlHint}`,
      502,
      'SUPABASE_TRANSPORT_ERROR',
      rawDetails
    );
  }

  if (pgCode === '42501') {
    return new BookingError(
      `Permissão bloqueada pelas políticas RLS na tabela "${table}". Verifique SUPABASE_SERVICE_ROLE_KEY no Vercel e execute 007_fix_register_rls.sql no Supabase.`,
      500,
      'RLS_BLOCKED',
      `${table}: ${rawDetails}`
    );
  }

  if (pgCode === '42P01' || pgCode === '42703') {
    return new BookingError(
      `Base de dados Supabase desactualizada (tabela/coluna em falta em "${table}"). Execute todas as migrações 001 a 007 no SQL Editor do Supabase.`,
      500,
      'MISSING_MIGRATION',
      `${table} (${pgCode}): ${rawDetails}`
    );
  }

  if (pgCode === '23505') {
    const isShopDuplicate =
      table === 'barbershops' || (error.message ?? '').toLowerCase().includes('slug');
    return new BookingError(
      isShopDuplicate
        ? 'Esta barbearia já existe, escolhe outro nome'
        : 'Este email ou registo já existe. Tente entrar em /login ou use outros dados.',
      409,
      isShopDuplicate ? 'SLUG_EXISTS' : 'DUPLICATE_RECORD',
      rawDetails
    );
  }

  if (pgCode === '23502') {
    return new BookingError(
      `Campo obrigatório em falta ao gravar em "${table}" (${pgCode}): ${error.message || rawDetails}.`,
      500,
      'NOT_NULL_VIOLATION',
      rawDetails
    );
  }

  if (pgCode === '23503') {
    return new BookingError(
      `Referência inválida (FK) ao gravar em "${table}". Verifique se a migração 005_fase5.sql (subscription_plans) foi aplicada no Supabase.`,
      500,
      'FOREIGN_KEY_ERROR',
      `${table}: ${rawDetails}`
    );
  }

  if (pgCode === '23514') {
    return new BookingError(
      `Valor rejeitado por constraint CHECK em "${table}" (${pgCode}): ${error.message || rawDetails}.`,
      400,
      'CHECK_VIOLATION',
      rawDetails
    );
  }

  return new BookingError(
    `Erro Postgres na tabela "${table}" (${pgCode}): ${error.message || 'erro desconhecido'}.`,
    500,
    'DB_ERROR',
    rawDetails
  );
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

  const envDiag = getSupabaseEnvDiagnostics();
  const supabase = getSupabaseClient();
  const adminClient = getSupabaseAdminClient();

  console.info('[api/register] Início de registo de barbearia', {
    slug,
    city,
    planCode,
    mode: supabase ? 'supabase' : 'demo',
    ...envDiag,
  });

  if (supabase) {
    const readClient = adminClient ?? supabase;

    // 1. Verificar se o slug já existe
    const { data: existingSlug, error: slugCheckError } = await readClient
      .from('barbershops')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (slugCheckError) {
      throw formatSupabaseStepError('verificar_slug', 'barbershops', slugCheckError);
    }

    if (existingSlug) {
      throw new BookingError(
        'Esta barbearia já existe, escolhe outro nome',
        409,
        'SLUG_EXISTS'
      );
    }

    // 2. Criar utilizador no Supabase Auth
    let createdUserId: string | null = null;
    let createdFreshAuthUser = false;
    let writeClient = adminClient;

    if (adminClient) {
      const { data: createdAuth, error: adminAuthError } =
        await adminClient.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: ownerName, role: 'dono' },
        });

      if (adminAuthError || !createdAuth?.user) {
        const msg = adminAuthError?.message || 'Não foi possível criar a conta de acesso.';
        const isAlreadyRegistered =
          msg.toLowerCase().includes('already') || msg.toLowerCase().includes('registered');

        if (isAlreadyRegistered) {
          // Verifica se foi um utilizador órfão de uma tentativa anterior falhada (sem user_profiles)
          const { data: existingProfile } = await adminClient
            .from('user_profiles')
            .select('id, barbershop_id')
            .eq('email', email)
            .maybeSingle();

          if (!existingProfile) {
            const { data: usersPage } = await adminClient.auth.admin.listUsers({
              page: 1,
              perPage: 200,
            });
            const orphanUser = (usersPage?.users ?? []).find(
              (u) => (u.email ?? '').toLowerCase() === email
            );

            if (orphanUser) {
              console.warn('[api/register] A recuperar utilizador Auth órfão sem barbearia', {
                userId: orphanUser.id,
              });
              await adminClient.auth.admin.updateUserById(orphanUser.id, {
                password,
                email_confirm: true,
                user_metadata: { full_name: ownerName, role: 'dono' },
              });
              createdUserId = orphanUser.id;
            }
          }
        }

        if (!createdUserId) {
          console.error('[api/register] Erro em auth.admin.createUser', {
            code: adminAuthError?.code,
            status: adminAuthError?.status,
            message: adminAuthError?.message,
          });
          throw new BookingError(
            isAlreadyRegistered
              ? 'Este email já está registado. Entre em /login ou utilize outro email.'
              : `Erro ao criar conta no Supabase Auth: ${msg}`,
            isAlreadyRegistered ? 409 : 400,
            isAlreadyRegistered ? 'EMAIL_EXISTS' : 'AUTH_ADMIN_CREATE_ERROR',
            msg
          );
        }
      } else {
        createdUserId = createdAuth.user.id;
        createdFreshAuthUser = true;
      }
    } else {
      console.warn(
        '[api/register] SUPABASE_SERVICE_ROLE_KEY não configurada; a tentar registo via auth.signUp.'
      );

      const { data: authSignUp, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: ownerName, role: 'dono' } },
      });

      if (authError || !authSignUp.user) {
        console.error('[api/register] Erro em auth.signUp (sem SUPABASE_SERVICE_ROLE_KEY)', {
          code: authError?.code,
          status: authError?.status,
          message: authError?.message,
        });
        throw new BookingError(
          `Erro ao criar conta (${authError?.message || 'falha no Supabase Auth'}). Recomenda-se configurar SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente do Vercel.`,
          400,
          'AUTH_SIGNUP_ERROR',
          authError?.message
        );
      }

      if (!authSignUp.session?.access_token) {
        console.error(
          '[api/register] auth.signUp devolveu session=null e SUPABASE_SERVICE_ROLE_KEY não está definida. O RLS bloqueará os inserts.'
        );
        throw new BookingError(
          'Falta configurar SUPABASE_SERVICE_ROLE_KEY no Vercel (Settings → Environment Variables). Sem esta chave, o Supabase exige confirmação de email e bloqueia a criação automática da barbearia por RLS.',
          500,
          'MISSING_SERVICE_ROLE_KEY',
          'Defina SUPABASE_SERVICE_ROLE_KEY (chave service_role do Supabase → Project Settings → API) no Vercel e faça Redeploy.'
        );
      }

      createdUserId = authSignUp.user.id;
      writeClient = getAuthenticatedSupabaseClient(authSignUp.session.access_token);
    }

    if (!writeClient || !createdUserId) {
      throw new BookingError(
        'Não foi possível inicializar a ligação segura ao Supabase para completar o registo.',
        500,
        'SUPABASE_CLIENT_INIT_ERROR'
      );
    }

    const rollbackRegistration = async (shopId?: string) => {
      try {
        if (shopId) {
          await writeClient!.from('barbershops').delete().eq('id', shopId);
        }
        if (adminClient && createdFreshAuthUser && createdUserId) {
          await adminClient.auth.admin.deleteUser(createdUserId);
        }
      } catch (rollbackErr) {
        console.error('[api/register] Erro secundário no rollback', rollbackErr);
      }
    };

    // 3. Criar barbearia (tenta com colunas completas 005/006; se 42703, tenta 005; se falhar, erro claro)
    const fullShopPayload = {
      slug,
      name: barbershopName,
      tagline: `Barbearia Premium em ${city}`,
      address: `${city}, Angola`,
      phone: normalizedPhone,
      whatsapp: normalizedPhone,
      owner_name: ownerName,
      owner_email: email,
      city,
      neighborhood: '',
      plan_code: planCode,
      status: 'ativa',
      opening_hour: 8,
      closing_hour: 20,
      working_days: [0, 1, 2, 3, 4, 5, 6],
      slot_interval_minutes: 30,
      active: true,
    };

    let shopInsert = await writeClient
      .from('barbershops')
      .insert(fullShopPayload)
      .select('*')
      .single();

    if (shopInsert.error && shopInsert.error.code === '42703') {
      console.warn(
        '[api/register] Algumas colunas da migração 006 ainda não existem em barbershops; a tentar com colunas base da Fase 5.',
        shopInsert.error.message
      );
      shopInsert = await writeClient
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
    }

    if (shopInsert.error || !shopInsert.data) {
      await rollbackRegistration();
      throw formatSupabaseStepError(
        'criar_barbearia',
        'barbershops',
        shopInsert.error ?? { message: 'Resposta vazia ao criar barbearia.' }
      );
    }

    const shopRow = shopInsert.data;

    // 4. Criar perfil do Dono em user_profiles
    const { error: profileError } = await writeClient.from('user_profiles').insert({
      id: createdUserId,
      barbershop_id: shopRow.id,
      role: 'dono',
      full_name: ownerName,
      email,
    });

    if (profileError) {
      await rollbackRegistration(shopRow.id);
      throw formatSupabaseStepError('criar_perfil_dono', 'user_profiles', profileError);
    }

    // 5. Criar os 4 serviços padrão da barbearia
    const { error: servicesError } = await writeClient.from('services').insert(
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

    if (servicesError) {
      await rollbackRegistration(shopRow.id);
      throw formatSupabaseStepError('criar_servicos_padrao', 'services', servicesError);
    }

    // 6. Criar barbeiro inicial (o próprio dono)
    let barberInsert = await writeClient.from('barbers').insert({
      barbershop_id: shopRow.id,
      name: ownerName,
      specialty: DEFAULT_BARBERS[0].specialty,
      experience_years: 5,
      avatar_initials: ownerName.slice(0, 2).toUpperCase(),
      phone: normalizedPhone,
      email,
      active: true,
    });

    if (barberInsert.error && barberInsert.error.code === '42703') {
      barberInsert = await writeClient.from('barbers').insert({
        barbershop_id: shopRow.id,
        name: ownerName,
        specialty: DEFAULT_BARBERS[0].specialty,
        experience_years: 5,
        avatar_initials: ownerName.slice(0, 2).toUpperCase(),
        active: true,
      });
    }

    if (barberInsert.error) {
      await rollbackRegistration(shopRow.id);
      throw formatSupabaseStepError('criar_barbeiro_inicial', 'barbers', barberInsert.error);
    }

    console.info('[api/register] Barbearia criada com sucesso no Supabase', {
      barbershopId: shopRow.id,
      slug,
      usedServiceRole: Boolean(adminClient),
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
      'Esta barbearia já existe, escolhe outro nome',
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
