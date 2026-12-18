import { NextResponse } from 'next/server';
import { BookingError } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import { persistPlatformCookies, registerNewBarbershop } from '@/lib/platform-repository';
import type { RegisterBarbershopInput } from '@/types/platform';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RegisterBarbershopInput>;
    const created = await registerNewBarbershop({
      barbershopName: body.barbershopName ?? '',
      ownerName: body.ownerName ?? '',
      phone: body.phone ?? '',
      email: body.email ?? '',
      city: body.city ?? 'Luanda',
      password: body.password ?? '',
      planCode: body.planCode,
    });

    const response = NextResponse.json(created.result, { status: 201 });
    if (created.demoShopsDelta || created.demoOwners) {
      persistPlatformCookies(response, {
        shopsDelta: created.demoShopsDelta,
        owners: created.demoOwners,
      });
    }
    if (created.demoInit) {
      persistDemoCookies(
        response,
        {
          config: created.demoInit.snapshot.config,
          services: created.demoInit.snapshot.services,
          barbers: created.demoInit.snapshot.barbers,
        },
        created.demoInit.slug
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
      { error: 'Não foi possível concluir o registo da barbearia.' },
      { status: 500 }
    );
  }
}
