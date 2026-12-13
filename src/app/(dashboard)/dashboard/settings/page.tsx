import type { ComponentProps } from 'react'
import { createClient } from '@/lib/supabase/server'
import { redirect, unstable_rethrow } from 'next/navigation'
import SettingsClient from './SettingsClient'

type ShopProp = ComponentProps<typeof SettingsClient>['shop']

export default async function SettingsPage() {
  let hasUser = false
  let shop: ShopProp | null = null
  let loadFailed = false

  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    hasUser = Boolean(user)

    if (user) {
      const { data, error } = await supabase
        .from('shops')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle()

      if (error) {
        loadFailed = true
      } else {
        shop = data
      }
    }
  } catch (err) {
    // Errors dyal Next l-dakhliya (redirect, DYNAMIC_SERVER_USAGE...) khassha t-t3awd t-tramma
    unstable_rethrow(err)
    console.warn('Settings load failed:', err)
    loadFailed = true
  }

  // redirect() kay-rmi exception dyal Next, khassha tkoun bara mn try/catch
  if (!hasUser && !loadFailed) redirect('/login')

  if (loadFailed || !shop) {
    return (
      <div className="max-w-lg mx-auto mt-10 p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm text-center" dir="rtl">
        تعذر تحميل إعدادات المحل حالياً. يرجى التأكد من اتصال قاعدة البيانات أو تحديث الصفحة.
      </div>
    )
  }

  return <SettingsClient shop={shop} />
}
