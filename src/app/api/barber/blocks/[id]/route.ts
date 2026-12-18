import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { BookingError } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import { deleteBarberBlock } from '@/lib/management-repository';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
    }
    if (session.role !== 'barbeiro') {
      return NextResponse.json({ error: 'Acesso reservado ao Barbeiro.' }, { status: 403 });
    }

    const result = await deleteBarberBlock(session, context.params.id);
    const response = NextResponse.json({ ok: true }, { status: 200 });
    if (result.demoPartial) {
      persistDemoCookies(response, result.demoPartial, session.barbershopSlug);
    }
    return response;
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Erro ao desbloquear horário.' }, { status: 500 });
  }
}
