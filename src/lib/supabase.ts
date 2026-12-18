import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedAdminClient: SupabaseClient | null = null;

function isNonPlaceholder(value: string | undefined, forbiddenSubstrings: string[]): boolean {
  if (!value || !value.trim()) return false;
  return !forbiddenSubstrings.some((marker) => value.includes(marker));
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return (
    isNonPlaceholder(url, ['seu-projeto']) &&
    isNonPlaceholder(anonKey, ['sua-chave'])
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return (
    isNonPlaceholder(url, ['seu-projeto']) &&
    isNonPlaceholder(serviceRoleKey, ['sua-chave', 'service-role-aqui'])
  );
}

export function getSupabaseEnvDiagnostics(): {
  hasUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
} {
  return {
    hasUrl: isNonPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_URL, ['seu-projeto']),
    hasAnonKey: isNonPlaceholder(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, ['sua-chave']),
    hasServiceRoleKey: isNonPlaceholder(process.env.SUPABASE_SERVICE_ROLE_KEY, [
      'sua-chave',
      'service-role-aqui',
    ]),
  };
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }

  return cachedClient;
}

/**
 * Cliente administrativo (apenas servidor) usando SUPABASE_SERVICE_ROLE_KEY.
 * Necessário para criar contas via auth.admin.createUser e fazer onboarding
 * atómico de novas barbearias sem ser bloqueado por RLS ou confirmação de email.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  if (!cachedAdminClient) {
    cachedAdminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }

  return cachedAdminClient;
}

export function getAuthenticatedSupabaseClient(accessToken?: string): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!accessToken) {
    return getSupabaseClient();
  }

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
