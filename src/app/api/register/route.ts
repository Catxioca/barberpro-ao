import { NextResponse } from 'next/server';
import { BookingError } from '@/lib/booking-repository';
import { persistDemoCookies } from '@/lib/demo-state';
import { persistPlatformCookies, registerNewBarbershop } from '@/lib/platform-repository';
import { getSupabaseEnvDiagnostics } from '@/lib/supabase';
import type { RegisterBarbershopInput } from '@/types/platform';

// Node.js Serverless Runtime no Vercel: evita falhas de transporte vc/edge/function
// ao chamar Supabase auth.admin + múltiplos inserts sequenciais.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const requestId = crypto.randomUUID().slice(0, 8);

  try {
    let body: Partial<RegisterBarbershopInput>;
    try {
      body = (await request.json()) as Partial<RegisterBarbershopInput>;
    } catch (parseError) {
      console.error(`[api/register][${requestId}] JSON inválido no corpo do pedido`, parseError);
      return NextResponse.json(
        { error: 'Dados do formulário inválidos.', code: 'INVALID_JSON', requestId },
        { status: 400 }
      );
    }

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
    const envDiag = getSupabaseEnvDiagnostics();

    if (error instanceof BookingError) {
      console.error(`[api/register][${requestId}] BookingError`, {
        code: error.code,
        status: error.status,
        message: error.message,
        details: error.details,
        envDiag,
      });
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          details: error.details,
          requestId,
        },
        { status: error.status }
      );
    }

    const errMessage = error instanceof Error ? error.message : String(error);
    const errStack = error instanceof Error ? error.stack : undefined;

    console.error(`[api/register][${requestId}] Erro inesperado`, {
      message: errMessage,
      stack: errStack,
      envDiag,
    });

    return NextResponse.json(
      {
        error: `Erro interno ao registar a barbearia: ${errMessage}`,
        code: 'REGISTER_INTERNAL_ERROR',
        details: !envDiag.hasServiceRoleKey && envDiag.hasUrl
          ? 'Verifique se SUPABASE_SERVICE_ROLE_KEY está definida nas variáveis de ambiente do Vercel.'
          : undefined,
        requestId,
      },
      { status: 500 }
    );
  }
}
