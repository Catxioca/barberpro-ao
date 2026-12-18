import { NextResponse } from 'next/server';
import { BookingError, createAppointment, getBookedSlots } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import type { CreateAppointmentInput } from '@/types/booking';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug') ?? 'elite-luanda';
    const barberId = searchParams.get('barberId') ?? '';
    const date = searchParams.get('date') ?? '';

    const availability = await getBookedSlots(slug, barberId, date);
    return NextResponse.json(availability, { status: 200 });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }

    return NextResponse.json(
      { error: 'Erro interno ao consultar disponibilidade de horários.', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreateAppointmentInput>;

    const result = await createAppointment({
      barbershopSlug: body.barbershopSlug ?? '',
      serviceId: body.serviceId ?? '',
      barberId: body.barberId ?? '',
      date: body.date ?? '',
      time: body.time ?? '',
      customerName: body.customerName ?? '',
      customerPhone: body.customerPhone ?? '',
      notes: body.notes,
      paymentChoice: body.paymentChoice,
      paymentReference: body.paymentReference,
      paymentApprovedOnline: body.paymentApprovedOnline,
    });

    const response = NextResponse.json({ appointment: result.appointment }, { status: 201 });
    if (result.demoAppointments) {
      persistDemoCookies(
        response,
        { appointments: result.demoAppointments },
        result.appointment.barbershopSlug
      );
    }
    return response;
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }

    return NextResponse.json(
      { error: 'Não foi possível concluir a marcação. Tente novamente.', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
