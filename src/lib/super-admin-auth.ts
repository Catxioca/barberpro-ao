import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { getAuthenticatedSupabaseClient, getSupabaseClient, isSupabaseConfigured } from './supabase';
import type { SuperAdminSession } from '@/types/platform';

export const SUPER_ADMIN_COOKIE_NAME = 'bp_super_admin';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export const DEFAULT_SUPER_ADMIN_EMAIL = 'superadmin@barberpro.ao';
export const DEFAULT_SUPER_ADMIN_PASSWORD = 'adminpro2026';

function getSecret(): string {
  return process.env.SUPER_ADMIN_SECRET || process.env.SESSION_SECRET || 'barberpro-ao-super-admin-v5';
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

async function sign(payloadB64: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  return bytesToBase64Url(new Uint8Array(sig));
}

export async function encodeSuperAdminToken(session: SuperAdminSession): Promise<string> {
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(session)));
  const signature = await sign(payloadB64);
  return `${payloadB64}.${signature}`;
}

export async function decodeSuperAdminToken(
  token: string | undefined
): Promise<SuperAdminSession | null> {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, providedSig] = token.split('.');
  if (!payloadB64 || !providedSig) return null;

  try {
    const expectedSig = await sign(payloadB64);
    if (expectedSig !== providedSig) return null;
    const json = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const parsed = JSON.parse(json) as SuperAdminSession;
    if (parsed?.role !== 'super_admin' || !parsed?.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isHttps(url?: string): boolean {
  return Boolean(url && url.startsWith('https://'));
}

export async function attachSuperAdminCookie(
  response: NextResponse,
  session: SuperAdminSession,
  requestUrl?: string
): Promise<void> {
  const token = await encodeSuperAdminToken(session);
  response.cookies.set(SUPER_ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps(requestUrl),
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

export function clearSuperAdminCookie(response: NextResponse, requestUrl?: string): void {
  response.cookies.set(SUPER_ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps(requestUrl),
    path: '/',
    maxAge: 0,
  });
}

export async function getSuperAdminSession(): Promise<SuperAdminSession | null> {
  const token = cookies().get(SUPER_ADMIN_COOKIE_NAME)?.value;
  const session = await decodeSuperAdminToken(token);
  if (!session) return null;

  if (session.mode === 'supabase' && isSupabaseConfigured() && session.accessToken) {
    const client = getAuthenticatedSupabaseClient(session.accessToken);
    if (!client) return null;
    const { data, error } = await client.auth.getUser(session.accessToken);
    if (error || !data?.user) return null;
  }

  return session;
}

export async function authenticateSuperAdmin(
  emailInput: string,
  passwordInput: string
): Promise<{ session?: SuperAdminSession; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  const password = passwordInput ?? '';

  if (!email || !password) {
    return { error: 'Indique o email e a palavra-passe do Super Admin.' };
  }

  // 1) Verifica credenciais dedicadas configuradas via variáveis de ambiente (ou padrão demo)
  const envEmail = (process.env.SUPER_ADMIN_EMAIL || DEFAULT_SUPER_ADMIN_EMAIL).toLowerCase();
  const envPassword = process.env.SUPER_ADMIN_PASSWORD || DEFAULT_SUPER_ADMIN_PASSWORD;

  if (email === envEmail && password === envPassword) {
    return {
      session: {
        userId: 'super-admin-platform',
        email: envEmail,
        fullName: 'Super Admin · BARBERPRO AO',
        role: 'super_admin',
        mode: isSupabaseConfigured() ? 'supabase' : 'demo',
      },
    };
  }

  // 2) Se Supabase estiver configurado, permite também login de utilizadores com role='super_admin'
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!authError && authData.user && authData.session) {
      const authedClient = getAuthenticatedSupabaseClient(authData.session.access_token);
      if (authedClient) {
        const { data: profile } = await authedClient
          .from('user_profiles')
          .select('role, full_name, email')
          .eq('id', authData.user.id)
          .maybeSingle();

        if (profile?.role === 'super_admin') {
          return {
            session: {
              userId: authData.user.id,
              email: profile.email || email,
              fullName: profile.full_name || 'Super Admin',
              role: 'super_admin',
              mode: 'supabase',
              accessToken: authData.session.access_token,
            },
          };
        }
      }
    }
  }

  return {
    error: 'Credenciais de Super Admin inválidas. Acesso restrito ao dono da plataforma.',
  };
}
