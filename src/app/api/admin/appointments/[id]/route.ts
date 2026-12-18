import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { BookingError } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import { updateAppointmentStatus } from '@/lib/management-repository';
import type { AppointmentStatus, PaymentMethod } from '@/types/booking';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 });
    }

    const body = (await request.json()) as {
      status?: AppointmentStatus;
      paymentMethod?: PaymentMethod;
    };
    if (!body.status) {
      return NextResponse.json({ error: 'Novo estado obrigatório.' }, { status: 400 });
    }

    const result = await updateAppointmentStatus(
      session,
      context.params.id,
      body.status,
      body.paymentMethod
    );

    const response = NextResponse.json(
      {
        appointment: result.appointment,
        cashAddedKz: result.cashAddedKz,
        paymentMethod: result.appointment.paymentMethod ?? null,
      },
      { status: 200 }
    );

    if (result.demoPartial) {
      persistDemoCookies(response, result.demoPartial, session.barbershopSlug);
    }
    return response;
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: 'Erro ao actualizar estado da marcação.' },
      { status: 500 }
    );
  }
}
