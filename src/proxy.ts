import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createSessionToken, createSessionSigningCookie, sessionCookieName, verifySessionToken } from '@/lib/security';

export default function proxy(request: NextRequest) {
  const isApiRoute = request.nextUrl.pathname.startsWith('/api/');
  if (isApiRoute) {
    const origin = request.headers.get('origin');
    if (origin) {
      try {
        if (new URL(origin).host !== request.headers.get('host')) {
          return Response.json({ error: 'Something went wrong. Please try again later.' }, { status: 403 });
        }
      } catch {
        return Response.json({ error: 'Something went wrong. Please try again later.' }, { status: 403 });
      }
    }

    const fetchSite = request.headers.get('sec-fetch-site');
    if (!origin && fetchSite === 'cross-site') {
      return Response.json({ error: 'Something went wrong. Please try again later.' }, { status: 403 });
    }

    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'no-store');
    return response;
  }

  const response = NextResponse.next();
  if (request.method === 'GET') {
    const cookieName = sessionCookieName();
    const currentToken = request.cookies.get(cookieName)?.value;
    if (!verifySessionToken(currentToken)) {
      const token = createSessionToken();
      if (token) {
        const cookie = createSessionSigningCookie(token);
        response.cookies.set(cookie.name, cookie.value, cookie.options);
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
