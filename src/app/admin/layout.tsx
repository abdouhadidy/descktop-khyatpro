import { createClient } from '@/lib/supabase/server'
import { redirect, unstable_rethrow } from 'next/navigation'
import { isAdminEmail } from '@/lib/admin'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  let hasUser = false
  let userEmail: string | null | undefined = null

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    hasUser = Boolean(user)
    userEmail = user?.email
  } catch (err) {
    unstable_rethrow(err)
    console.warn('Admin auth check failed:', err)
  }

  // redirect() kay-rmi exception dyal Next, khassha tkoun bara mn try/catch
  if (!hasUser) redirect('/login')
  if (!isAdminEmail(userEmail)) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center text-white font-bold text-sm">
            أ
          </div>
          <div>
            <h1 className="font-bold text-gray-900 text-sm">KhayatPro Admin</h1>
            <p className="text-xs text-gray-400">لوحة تحكم الأدمن</p>
          </div>
        </div>
        <form action="/auth/signout" method="post">
          <button type="submit" className="text-xs text-red-500 hover:text-red-700 font-medium">
            خروج
          </button>
        </form>
      </header>
      <main className="p-6">
        {children}
      </main>
    </div>
  )
}