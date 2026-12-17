import { NextResponse } from 'next/server';
import { clearSuperAdminCookie } from '@/lib/super-admin-auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  clearSuperAdminCookie(response, request.url);
  return response;
}
