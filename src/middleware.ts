import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_PATHS = ['/login', '/api/auth/login', '/api/auth/verify'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 允许 OPTIONS 预检请求通过
  if (request.method === 'OPTIONS') {
    return NextResponse.next();
  }

  const token = request.cookies.get('token')?.value;
  if (!token && !PUBLIC_PATHS.some(p => pathname.startsWith(p))) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, error: '未授权，请先登录' },
        { status: 401 }
      );
    }
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public/).*)'],
};
