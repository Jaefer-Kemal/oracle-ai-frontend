import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const token = request.cookies.get('oracle_token')?.value;
  const isAdminPage = request.nextUrl.pathname.startsWith('/admin');

  // If trying to access admin and no token, redirect to login
  if (isAdminPage && !token) {
    const loginUrl = new URL('/login', request.url);
    // Remember where we wanted to go
    loginUrl.searchParams.set('callbackUrl', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

// Next.js 16 Proxy Matching Paths
export const config = {
  matcher: ['/admin/:path*'],
};
