import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const PUBLIC_ROUTES = ['/login', '/register', '/verify-otp']
const ADMIN_ROUTES  = ['/admin']

export function proxy(request: NextRequest) {   // ← đổi middleware → proxy
  const { pathname } = request.nextUrl
  const token = request.cookies.get('access_token')?.value
  const role  = request.cookies.get('role')?.value

  const isPublic = PUBLIC_ROUTES.some((r) => pathname.startsWith(r))
  const isAdmin  = ADMIN_ROUTES.some((r) => pathname.startsWith(r))

  if (!token && !isPublic) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (token && isPublic) {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  if (token && isAdmin && role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/home', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
}