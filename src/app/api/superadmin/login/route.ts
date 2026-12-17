import { NextResponse } from 'next/server';
import {
  attachSuperAdminCookie,
  authenticateSuperAdmin,
} from '@/lib/super-admin-auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const { session, error } = await authenticateSuperAdmin(
      body.email ?? '',
      body.password ?? ''
    );

    if (error || !session) {
      return NextResponse.json(
        { error: error || 'Credenciais de Super Admin inválidas.' },
        { status: 401 }
      );
    }

    const response = NextResponse.json(
      {
        session: { ...session, accessToken: undefined },
        redirectTo: '/admin',
      },
      { status: 200 }
    );
    await attachSuperAdminCookie(response, session, request.url);
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Não foi possível iniciar sessão como Super Admin.' },
      { status: 500 }
    );
  }
}
