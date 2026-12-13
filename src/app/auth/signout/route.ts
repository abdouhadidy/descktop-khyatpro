import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    await supabase.auth.signOut()
  } catch (err) {
    // حتى لو فشل الاتصال بـ Supabase نرجع المستخدم لصفحة الدخول
    console.warn('Sign out request failed:', err)
  }
  // 303 = l-browser kay-dir GET l /login (7it 307 kay-3awd POST)
  return NextResponse.redirect(new URL('/login', request.url), 303)
}
