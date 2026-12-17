import { NextResponse } from 'next/server';
import { processPayment } from '@/lib/payments';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      amountKz?: number;
      customerPhone?: string;
      customerName?: string;
      barbershopSlug?: string;
      serviceName?: string;
      merchantReference?: string;
    };

    const result = await processPayment({
      amountKz: Number(body.amountKz ?? 0),
      customerPhone: body.customerPhone ?? '',
      customerName: body.customerName ?? 'Cliente',
      barbershopSlug: body.barbershopSlug ?? 'elite-luanda',
      serviceName: body.serviceName ?? 'Serviço de Barbearia',
      merchantReference: body.merchantReference,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Não foi possível processar o pagamento Multicaixa Express.';
    return NextResponse.json({ approved: false, error: message }, { status: 400 });
  }
}
