import { NextResponse } from 'next/server';
import {
  attachSessionCookie,
  authenticateWithPassword,
  getHomeRouteForRole,
} from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const { session, error } = await authenticateWithPassword(
      body.email ?? '',
      body.password ?? ''
    );

    if (error || !session) {
      return NextResponse.json(
        { error: error || 'Credenciais inválidas.' },
        { status: 401 }
      );
    }

    const safeSession = { ...session, accessToken: undefined };
    const response = NextResponse.json(
      {
        session: safeSession,
        redirectTo: getHomeRouteForRole(session.role),
      },
      { status: 200 }
    );

    await attachSessionCookie(response, session, request.url);
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Não foi possível processar o início de sessão.' },
      { status: 500 }
    );
  }
}
