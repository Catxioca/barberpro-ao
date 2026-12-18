import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { BookingError } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import { createService, listServices } from '@/lib/management-repository';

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

    const services = await listServices(session);
    return NextResponse.json({ services, mode: session.mode }, { status: 200 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Erro ao listar serviços.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
    }
    if (session.role !== 'dono') {
      return NextResponse.json({ error: 'Acesso reservado ao Dono.' }, { status: 403 });
    }

    const body = await request.json();
    const result = await createService(session, {
      name: body.name,
      description: body.description,
      priceKz: body.priceKz,
      durationMinutes: body.durationMinutes,
    });

    const response = NextResponse.json({ service: result.service }, { status: 201 });
    if (result.demoPartial) {
      persistDemoCookies(response, result.demoPartial, session.barbershopSlug);
    }
    return response;
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Erro ao criar serviço.' }, { status: 500 });
  }
}
