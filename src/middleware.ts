import { NextResponse, type NextRequest } from 'next/server';
import { decodeSessionToken, getHomeRouteForRole, SESSION_COOKIE_NAME } from '@/lib/auth';
import { decodeSuperAdminToken, SUPER_ADMIN_COOKIE_NAME } from '@/lib/super-admin-auth';

const OWNER_ROUTES = [
  '/dashboard',
  '/barbeiros',
  '/servicos',
  '/clientes',
  '/caixa',
  '/relatorios',
  '/lembretes',
  '/definicoes',
];
const BARBER_ROUTES = ['/minha-agenda'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protecção separada do Super Admin (/admin e /admin/login)
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const superToken = request.cookies.get(SUPER_ADMIN_COOKIE_NAME)?.value;
    const superSession = await decodeSuperAdminToken(superToken);

    if (pathname === '/admin/login') {
      if (superSession) {
        return NextResponse.redirect(new URL('/admin', request.url));
      }
      return NextResponse.next();
    }

    if (!superSession) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    return NextResponse.next();
  }

  // Protecção das rotas das barbearias (DONO e BARBEIRO)
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await decodeSessionToken(token);

  const isOwnerRoute = OWNER_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isBarberRoute = BARBER_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isOwnerRoute || isBarberRoute) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (isOwnerRoute && session.role !== 'dono') {
      return NextResponse.redirect(new URL('/minha-agenda', request.url));
    }

    if (isBarberRoute && session.role !== 'barbeiro') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  if (pathname === '/login' && session) {
    return NextResponse.redirect(new URL(getHomeRouteForRole(session.role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/login',
    '/admin',
    '/admin/:path*',
    '/dashboard/:path*',
    '/barbeiros/:path*',
    '/servicos/:path*',
    '/clientes/:path*',
    '/caixa/:path*',
    '/relatorios/:path*',
    '/lembretes/:path*',
    '/definicoes/:path*',
    '/minha-agenda/:path*',
  ],
};
