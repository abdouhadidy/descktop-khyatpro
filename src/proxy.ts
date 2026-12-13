import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  try {
    return await updateSession(request)
  } catch (error) {
    // Ila Supabase ma-jawbch (offline / timeout), ma-n-7bsouch l-app kamla.
    // L-protection dyal /dashboard kayna f layout (getUser + redirect).
    console.warn('Auth session refresh failed:', error)
    return NextResponse.next()
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|\\.well-known|manifest\\.json|sw\\.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp3)$).*)',
  ],
}
