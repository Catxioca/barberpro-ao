import { NextResponse } from 'next/server';
import { BookingError } from '@/lib/booking-repository';
import { getSuperAdminDashboardData } from '@/lib/platform-repository';
import { getSuperAdminSession } from '@/lib/super-admin-auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSuperAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Autenticação de Super Admin obrigatória.' },
        { status: 401 }
      );
    }

    const data = await getSuperAdminDashboardData(session);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: 'Erro ao carregar painel Super Admin.' },
      { status: 500 }
    );
  }
}
