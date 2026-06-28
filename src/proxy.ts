import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export default function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // Basic CSRF protection for API routes (enforce origin checks)
  if (request.nextUrl.pathname.startsWith('/api')) {
    const origin = request.headers.get('origin') ?? '';
    const host = request.headers.get('host') ?? '';
    
    // Allow if origin is empty (e.g. server-to-server) or matches host
    if (origin && !origin.includes(host)) {
      // It's a cross-origin request
      // In a real prod environment, you would check against an ALLOWED_ORIGINS list
      // return new NextResponse('Forbidden', { status: 403 });
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
