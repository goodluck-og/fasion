import { NextResponse } from 'next/server';

// Temporary demo: after NEXT_PUBLIC_DEMO_END_DATE the public site locks to
// /expired, while /admin and the APIs stay reachable so the founder keeps access.
export function middleware(request) {
  const end = process.env.NEXT_PUBLIC_DEMO_END_DATE;
  if (!end) return NextResponse.next();
  if (Date.now() <= new Date(`${end}T23:59:59`).getTime()) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname === '/expired' || pathname.startsWith('/admin') || pathname.startsWith('/api')) {
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname = '/expired';
  return NextResponse.rewrite(url);
}

// Skip Next internals and any file with an extension (e.g. /models/male.glb).
export const config = { matcher: ['/((?!_next/|.*\\.).*)'] };
