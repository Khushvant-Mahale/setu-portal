import type { Role } from '@prisma/client';
import { NextResponse, type NextRequest } from 'next/server';
import { ROLE_DASHBOARD_PATHS, ROLE_HOME_PATH } from '@/lib/rbac';
import { decodeAuthToken, AUTH_COOKIE_NAME } from '@/lib/session';

function buildLoginRedirect(request: NextRequest) {
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('next', request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = await decodeAuthToken(token);

  const isAuthRoute = pathname === '/login' || pathname === '/register';
  const isDashboardRoute = pathname.startsWith('/dashboard');

  if (isAuthRoute && session) {
    const redirectPath = ROLE_HOME_PATH[session.role as Role] ?? '/dashboard';
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }

  if (!isDashboardRoute) {
    return NextResponse.next();
  }

  if (!session) {
    return buildLoginRedirect(request);
  }

  if (session.role === 'CYBER_AGENT' || session.role === 'PROCESSOR') {
    if (!session.onboarded) {
      if (pathname !== '/dashboard/onboarding') {
        return NextResponse.redirect(new URL('/dashboard/onboarding', request.url));
      }
    } else {
      if (pathname === '/dashboard/onboarding') {
        const redirectPath = ROLE_HOME_PATH[session.role as Role] ?? '/dashboard';
        return NextResponse.redirect(new URL(redirectPath, request.url));
      }
    }
  }

  const allowedPaths = ROLE_DASHBOARD_PATHS[session.role as Role] ?? [];
  const hasAccess = allowedPaths.some((allowedPath) => {
    if (allowedPath === '/dashboard') {
      return pathname === '/dashboard';
    }

    return pathname === allowedPath || pathname.startsWith(`${allowedPath}/`);
  });

  if (!hasAccess) {
    const redirectPath = ROLE_HOME_PATH[session.role as Role] ?? '/dashboard';
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/login', '/register', '/dashboard/:path*'],
};
