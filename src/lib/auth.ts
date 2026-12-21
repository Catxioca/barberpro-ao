import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { getBarbershopPlatformInfo, readRegisteredDemoOwners } from './platform-repository';
import { getAuthenticatedSupabaseClient, getSupabaseClient, isSupabaseConfigured } from './supabase';
import type { AuthSession, UserRole } from '@/types/management';

export const SESSION_COOKIE_NAME = 'bp_session';

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 dias

export interface DemoAccount {
  userId: string;
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  barbershopId: string;
  barbershopSlug: string;
  barbershopName: string;
  barberId: string | null;
  barberName: string | null;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    userId: 'demo-owner-001',
    email: 'dono@barberpro.ao',
    password: 'barberpro123',
    fullName: 'António Sebastião',
    role: 'dono',
    barbershopId: 'demo-elite-luanda',
    barbershopSlug: 'elite-luanda',
    barbershopName: 'Barbearia Elite Luanda',
    barberId: null,
    barberName: null,
  },
  {
    userId: 'demo-barber-001',
    email: 'mateus@barberpro.ao',
    password: 'barberpro123',
    fullName: 'Mestre Mateus',
    role: 'barbeiro',
    barbershopId: 'demo-elite-luanda',
    barbershopSlug: 'elite-luanda',
    barbershopName: 'Barbearia Elite Luanda',
    barberId: '33333333-3333-4333-8333-333333333301',
    barberName: 'Mestre Mateus',
  },
  {
    userId: 'demo-barber-002',
    email: 'helio@barberpro.ao',
    password: 'barberpro123',
    fullName: 'Hélio Kiala',
    role: 'barbeiro',
    barbershopId: 'demo-elite-luanda',
    barbershopSlug: 'elite-luanda',
    barbershopName: 'Barbearia Elite Luanda',
    barberId: '33333333-3333-4333-8333-333333333302',
    barberName: 'Hélio Kiala',
  },
  {
    userId: 'demo-barber-003',
    email: 'edson@barberpro.ao',
    password: 'barberpro123',
    fullName: 'Edson Domingos',
    role: 'barbeiro',
    barbershopId: 'demo-elite-luanda',
    barbershopSlug: 'elite-luanda',
    barbershopName: 'Barbearia Elite Luanda',
    barberId: '33333333-3333-4333-8333-333333333303',
    barberName: 'Edson Domingos',
  },
];

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || 'barberpro-ao-edge-session-secret-v2';
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLength));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function signPayload(payloadB64: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(getSessionSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  return bytesToBase64Url(new Uint8Array(sig));
}

export async function encodeSessionToken(session: AuthSession): Promise<string> {
  const json = JSON.stringify(session);
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(json));
  const sig = await signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export async function decodeSessionToken(token: string | undefined): Promise<AuthSession | null> {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, providedSig] = token.split('.');
  if (!payloadB64 || !providedSig) return null;

  try {
    const expectedSig = await signPayload(payloadB64);
    if (expectedSig !== providedSig) return null;
    const json = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const parsed = JSON.parse(json) as AuthSession;
    if (!parsed?.userId || !parsed?.role || !parsed?.barbershopId) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function isHttpsRequest(requestUrl?: string): boolean {
  if (!requestUrl) return false;
  return requestUrl.startsWith('https://');
}

export async function attachSessionCookie(
  response: NextResponse,
  session: AuthSession,
  requestUrl?: string
): Promise<void> {
  const token = await encodeSessionToken(session);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(requestUrl),
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse, requestUrl?: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(requestUrl),
    path: '/',
    maxAge: 0,
  });
}

export async function getServerSession(): Promise<AuthSession | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await decodeSessionToken(token);
  if (!session) return null;

  if (session.mode === 'supabase' && isSupabaseConfigured()) {
    if (!session.accessToken) return null;
    const client = getAuthenticatedSupabaseClient(session.accessToken);
    if (!client) return null;
    try {
      const { data, error } = await client.auth.getUser(session.accessToken);
      if (error || !data?.user) {
        return null;
      }
    } catch {
      return null;
    }
  }

  return session;
}

export function getHomeRouteForRole(role: UserRole): string {
  return role === 'dono' ? '/dashboard' : '/minha-agenda';
}

export async function authenticateWithPassword(
  emailInput: string,
  passwordInput: string
): Promise<{ session?: AuthSession; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput ?? '';

  if (!email || !password) {
    return { error: 'Indique o email e a palavra-passe.' };
  }

  const supabase = getSupabaseClient();

  if (supabase) {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData.user || !authData.session) {
      return { error: 'Email ou palavra-passe inválidos.' };
    }

    const authedClient = getAuthenticatedSupabaseClient(authData.session.access_token);
    if (!authedClient) {
      return { error: 'Não foi possível iniciar sessão no Supabase.' };
    }

    const { data: profile, error: profileError } = await authedClient
      .from('user_profiles')
      .select('role, barbershop_id, barber_id, full_name, email')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return {
        error:
          'Conta autenticada, mas sem perfil configurado em user_profiles (DONO ou BARBEIRO).',
      };
    }

    const { data: shop } = await authedClient
      .from('barbershops')
      .select('id, slug, name, status')
      .eq('id', profile.barbershop_id)
      .maybeSingle();

    if (shop?.status === 'bloqueada') {
      return {
        error:
          'Acesso suspenso: esta barbearia encontra-se temporariamente bloqueada. Contacte o suporte BARBERPRO AO.',
      };
    }

    let barberName: string | null = null;
    if (profile.barber_id) {
      const { data: barber } = await authedClient
        .from('barbers')
        .select('name')
        .eq('id', profile.barber_id)
        .maybeSingle();
      barberName = barber?.name ?? null;
    }

    const session: AuthSession = {
      userId: authData.user.id,
      email: profile.email || email,
      fullName: profile.full_name || email,
      role: profile.role === 'barbeiro' ? 'barbeiro' : 'dono',
      barbershopId: profile.barbershop_id,
      barbershopSlug: shop?.slug ?? 'elite-luanda',
      barbershopName: shop?.name ?? 'Barbearia Elite Luanda',
      barberId: profile.barber_id ?? null,
      barberName,
      mode: 'supabase',
      accessToken: authData.session.access_token,
    };

    return { session };
  }

  // Modo demonstração (quando Supabase ainda não está configurado)
  const registeredOwners = readRegisteredDemoOwners();
  const registeredMatch = registeredOwners.find(
    (item) => item.email.toLowerCase() === email && item.password === password
  );

  if (registeredMatch) {
    const shopInfo = await getBarbershopPlatformInfo(registeredMatch.barbershopSlug);
    if (shopInfo.status === 'bloqueada') {
      return {
        error:
          'Acesso suspenso: esta barbearia encontra-se temporariamente bloqueada. Contacte o suporte BARBERPRO AO.',
      };
    }

    return {
      session: {
        userId: `demo-owner-${registeredMatch.barbershopSlug}`,
        email: registeredMatch.email,
        fullName: registeredMatch.fullName,
        role: 'dono',
        barbershopId: registeredMatch.barbershopId,
        barbershopSlug: registeredMatch.barbershopSlug,
        barbershopName: registeredMatch.barbershopName,
        barberId: null,
        barberName: null,
        mode: 'demo',
      },
    };
  }

  const account = DEMO_ACCOUNTS.find(
    (item) => item.email.toLowerCase() === email && item.password === password
  );

  if (!account) {
    return {
      error:
        'Credenciais inválidas. Em modo demonstração use dono@barberpro.ao ou mateus@barberpro.ao (palavra-passe: barberpro123).',
    };
  }

  const shopInfo = await getBarbershopPlatformInfo(account.barbershopSlug);
  if (shopInfo.status === 'bloqueada') {
    return {
      error:
        'Acesso suspenso: esta barbearia encontra-se temporariamente bloqueada. Contacte o suporte BARBERPRO AO.',
    };
  }

  return {
    session: {
      userId: account.userId,
      email: account.email,
      fullName: account.fullName,
      role: account.role,
      barbershopId: account.barbershopId,
      barbershopSlug: account.barbershopSlug,
      barbershopName: account.barbershopName,
      barberId: account.barberId,
      barberName: account.barberName,
      mode: 'demo',
    },
  };
}
