import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  return NextResponse.json(
    { session: { ...session, accessToken: undefined } },
    { status: 200 }
  );
}
