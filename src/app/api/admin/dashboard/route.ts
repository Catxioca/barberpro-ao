import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { BookingError } from '@/lib/booking-repository';
import { getOwnerDashboardData } from '@/lib/management-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
    }
    if (session.role !== 'dono') {
      return NextResponse.json(
        { error: 'Acesso reservado ao Dono da barbearia.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') ?? undefined;
    const barberId = searchParams.get('barberId') ?? undefined;
    const status = searchParams.get('status') ?? undefined;

    const data = await getOwnerDashboardData(session, date, barberId, status);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Erro ao carregar o dashboard.' }, { status: 500 });
  }
}
