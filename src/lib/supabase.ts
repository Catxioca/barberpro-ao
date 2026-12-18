import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function cleanEnvValue(value: string | undefined): string {
  return (value ?? '').trim();
}

function isNonPlaceholder(value: string, forbiddenSubstrings: string[]): boolean {
  if (!value) return false;
  return !forbiddenSubstrings.some((marker) => value.includes(marker));
}

function getCleanSupabaseUrl(): string {
  return cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/+$/, '');
}

function getCleanAnonKey(): string {
  return cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

function getCleanServiceRoleKey(): string {
  return cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function noStoreFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return fetch(input, { ...init, cache: 'no-store' });
}

export function isSupabaseConfigured(): boolean {
  const url = getCleanSupabaseUrl();
  const anonKey = getCleanAnonKey();
  return (
    isNonPlaceholder(url, ['seu-projeto']) &&
    isNonPlaceholder(anonKey, ['sua-chave'])
  );
}

export function isSupabaseAdminConfigured(): boolean {
  const url = getCleanSupabaseUrl();
  const serviceRoleKey = getCleanServiceRoleKey();
  return (
    isNonPlaceholder(url, ['seu-projeto']) &&
    isNonPlaceholder(serviceRoleKey, ['sua-chave', 'service-role-aqui'])
  );
}

export function getSupabaseEnvDiagnostics(): {
  hasUrl: boolean;
  urlHost: string | null;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
} {
  const url = getCleanSupabaseUrl();
  let urlHost: string | null = null;
  if (url) {
    try {
      urlHost = new URL(url).host;
    } catch {
      urlHost = 'INVALID_URL_FORMAT';
    }
  }

  return {
    hasUrl: isNonPlaceholder(url, ['seu-projeto']),
    urlHost,
    hasAnonKey: isNonPlaceholder(getCleanAnonKey(), ['sua-chave']),
    hasServiceRoleKey: isNonPlaceholder(getCleanServiceRoleKey(), [
      'sua-chave',
      'service-role-aqui',
    ]),
  };
}

/**
 * Cria sempre uma instância nova por pedido (sem cache global de módulo)
 * para evitar erros de isolamento I/O em Vercel Edge Runtime e garantir
 * variáveis de ambiente limpas (.trim()).
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  return createClient(getCleanSupabaseUrl(), getCleanAnonKey(), {
    global: {
      fetch: noStoreFetch,
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Cliente administrativo (apenas servidor) usando SUPABASE_SERVICE_ROLE_KEY.
 * Faz bypass de RLS e permite criar contas via auth.admin.createUser.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }

  return createClient(getCleanSupabaseUrl(), getCleanServiceRoleKey(), {
    global: {
      fetch: noStoreFetch,
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getAuthenticatedSupabaseClient(accessToken?: string): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!accessToken) {
    return getSupabaseClient();
  }

  return createClient(getCleanSupabaseUrl(), getCleanAnonKey(), {
    global: {
      fetch: noStoreFetch,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
