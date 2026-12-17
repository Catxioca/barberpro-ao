import { NextResponse } from 'next/server';
import { BookingError, getBookedSlots } from '@/lib/booking-repository';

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
