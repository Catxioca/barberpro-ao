import { NextResponse } from 'next/server';
import { BookingError } from '@/lib/booking-repository';
import type { PlanCode } from '@/lib/plans';
import {
  persistPlatformCookies,
  updateBarbershopPlatformSettings,
} from '@/lib/platform-repository';
import { getSuperAdminSession } from '@/lib/super-admin-auth';
import type { BarbershopStatus } from '@/types/platform';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  try {
    const session = await getSuperAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Autenticação de Super Admin obrigatória.' },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      status?: BarbershopStatus;
      planCode?: PlanCode;
    };

    const updated = await updateBarbershopPlatformSettings(session, context.params.id, {
      status: body.status,
      planCode: body.planCode,
    });

    const response = NextResponse.json({ barbershop: updated.barbershop }, { status: 200 });
    if (updated.demoShopsDelta) {
      persistPlatformCookies(response, { shopsDelta: updated.demoShopsDelta });
    }
    return response;
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: 'Erro ao actualizar estado ou plano da barbearia.' },
      { status: 500 }
    );
  }
}
