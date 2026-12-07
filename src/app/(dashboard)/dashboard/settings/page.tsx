import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: shop, error } = await supabase
    .from('shops')
    .select('*')
    .eq('owner_id', user.id)
    .maybeSingle()

  if (error || !shop) {
    return (
      <div className="max-w-lg mx-auto mt-10 p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm text-center" dir="rtl">
        تعذر تحميل إعدادات المحل حالياً. يرجى التأكد من اتصال قاعدة البيانات أو تحديث الصفحة.
      </div>
    )
  }

  return <SettingsClient shop={shop} />
}