import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  try {
    // 1. Jarreb t-dder Session update 
    return await updateSession(request)
  } catch (error) {
    console.warn('Auth session refresh error, redirecting to login:', error)

    // 2. Ila kan l-path kay-bda b /dashboard w wqe3 mshkil f l-refresh token
    if (request.nextUrl.pathname.startsWith('/dashboard')) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/login'
      
      // Khlli l-response y-msah l-cookies l-qdam lli m-fskhin
      const response = NextResponse.redirect(loginUrl)
      response.cookies.delete('sb-access-token')
      response.cookies.delete('sb-refresh-token')
      
      return response
    }

    // Swrt-ha khlli l-request y-douze 3adi
    return NextResponse.next()
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}