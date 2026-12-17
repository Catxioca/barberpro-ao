import { NextResponse } from 'next/server';
import { getReportsData } from '@/lib/analytics-repository';
import { getServerSession } from '@/lib/auth';
import { BookingError } from '@/lib/booking-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
    }
    if (session.role !== 'dono') {
      return NextResponse.json({ error: 'Acesso reservado ao Dono.' }, { status: 403 });
    }

    const data = await getReportsData(session);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Erro ao gerar relatórios.' }, { status: 500 });
  }
}
