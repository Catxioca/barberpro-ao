import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { BookingError } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import {
  getBarbershopSettings,
  updateBarbershopSettings,
} from '@/lib/management-repository';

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

    const settings = await getBarbershopSettings(session);
    return NextResponse.json({ settings }, { status: 200 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: 'Erro ao carregar definições da barbearia.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
    }
    if (session.role !== 'dono') {
      return NextResponse.json({ error: 'Acesso reservado ao Dono.' }, { status: 403 });
    }

    const body = await request.json();
    const updated = await updateBarbershopSettings(session, {
      name: body.name,
      tagline: body.tagline,
      whatsapp: body.whatsapp,
      city: body.city,
      neighborhood: body.neighborhood,
      openingHour: body.openingHour,
      closingHour: body.closingHour,
      workingDays: body.workingDays,
      logoUrl: body.logoUrl,
    });

    const response = NextResponse.json({ settings: updated.settings }, { status: 200 });
    if (updated.demoPartial) {
      persistDemoCookies(response, updated.demoPartial, session.barbershopSlug);
    }
    return response;
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: 'Erro ao guardar definições da barbearia.' },
      { status: 500 }
    );
  }
}
