import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { BookingError } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import { createBarberBlocks } from '@/lib/management-repository';
import type { BlockReason } from '@/types/management';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
    }
    if (session.role !== 'barbeiro') {
      return NextResponse.json({ error: 'Acesso reservado ao Barbeiro.' }, { status: 403 });
    }

    const body = (await request.json()) as {
      date?: string;
      times?: string[];
      time?: string;
      reason?: BlockReason;
      notes?: string;
    };

    const times = Array.isArray(body.times)
      ? body.times
      : body.time
      ? [body.time]
      : [];

    const result = await createBarberBlocks(session, {
      date: body.date ?? '',
      times,
      reason: body.reason ?? 'almoco',
      notes: body.notes,
    });

    const response = NextResponse.json({ blocks: result.blocks }, { status: 201 });
    if (result.demoPartial) {
      persistDemoCookies(response, result.demoPartial, session.barbershopSlug);
    }
    return response;
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Erro ao bloquear horário.' }, { status: 500 });
  }
}
