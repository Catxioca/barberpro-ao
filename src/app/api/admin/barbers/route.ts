import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { BookingError } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import { createBarber, listBarbersWithRevenue } from '@/lib/management-repository';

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

    const barbers = await listBarbersWithRevenue(session);
    return NextResponse.json({ barbers, mode: session.mode }, { status: 200 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Erro ao listar barbeiros.' }, { status: 500 });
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
    const result = await createBarber(session, {
      name: body.name,
      phone: body.phone,
      specialty: body.specialty,
      photoUrl: body.photoUrl,
      experienceYears: body.experienceYears,
    });

    const response = NextResponse.json({ barber: result.barber }, { status: 201 });
    if (result.demoPartial) {
      persistDemoCookies(response, result.demoPartial, session.barbershopSlug);
    }
    return response;
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Erro ao criar barbeiro.' }, { status: 500 });
  }
}
