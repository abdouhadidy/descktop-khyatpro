import { createClient } from '@/lib/supabase/server'
import { redirect, unstable_rethrow } from 'next/navigation'
import Link from 'next/link'
import { AlertTriangle, CreditCard, ArrowLeft } from 'lucide-react'

export default async function RenewPage() {
  let hasUser = false
  let shop: { id: string; name: string } | null = null
  let subscription: { status: string; end_date: string | null; plan_type: string | null } | null = null

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    hasUser = Boolean(user)

    if (user) {
      const { data: shopData } = await supabase
        .from('shops')
        .select('id, name')
        .eq('owner_id', user.id)
        .single()
      shop = shopData

      if (shopData) {
        const { data: subData } = await supabase
          .from('subscriptions')
          .select('status, end_date, plan_type')
          .eq('shop_id', shopData.id)
          .single()
        subscription = subData
      }
    }
  } catch (err) {
    unstable_rethrow(err)
    console.warn('Renew page load failed:', err)
  }

  // redirect() kay-rmi exception dyal Next, khassha tkoun bara mn try/catch
  if (!hasUser) redirect('/login')
  if (!shop) redirect('/login')

  // إذا الاشتراك مو منتهي → رجع للداشبورد
  if (subscription?.status !== 'expired') redirect('/dashboard')

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">

        {/* Logo */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white text-2xl font-bold mb-4 shadow-lg">
            ت
          </div>
          <h1 className="text-2xl font-bold text-gray-900">KhayatPro</h1>
        </div>

        {/* Expired Card */}
        <div className="bg-white rounded-2xl border border-red-100 shadow-xl p-8 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center">
              <AlertTriangle size={32} className="text-red-500" />
            </div>
          </div>

          <h2 className="text-xl font-bold text-gray-900 mb-2">
            انتهى اشتراك {shop.name}
          </h2>
          <p className="text-gray-500 text-sm leading-relaxed mb-6">
            لقد انتهت صلاحية اشتراكك في KhayatPro.
            جدد اشتراكك الآن للاستمرار في إدارة محلك بشكل احترافي.
          </p>

          {subscription?.end_date && (
            <div className="bg-red-50 rounded-xl px-4 py-3 mb-6 text-sm text-red-600">
              انتهى بتاريخ: {new Date(subscription.end_date).toLocaleDateString('ar-MA')}
            </div>
          )}

          {/* Plans Summary */}
          <div className="space-y-3 mb-6 text-right">
            {[
              { label: 'شهرية', price: '120 د.م/شهر', color: 'border-blue-100 bg-blue-50' },
              { label: 'سنوية ⭐', price: '990 د.م/سنة', color: 'border-green-100 bg-green-50' },
              { label: 'مدى الحياة 👑', price: '1990 د.م مرة واحدة', color: 'border-purple-100 bg-purple-50' },
            ].map(plan => (
              <div key={plan.label} className={`flex justify-between items-center px-4 py-3 rounded-xl border ${plan.color}`}>
                <span className="font-semibold text-gray-900 text-sm">{plan.price}</span>
                <span className="text-sm text-gray-700">{plan.label}</span>
              </div>
            ))}
          </div>

          <Link
            href="/dashboard/subscription"
            className="flex items-center justify-center gap-2 w-full bg-blue-600 text-white font-semibold py-3 px-6 rounded-xl hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200 mb-3"
          >
            <CreditCard size={18} />
            جدد اشتراكك الآن
          </Link>

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="flex items-center justify-center gap-2 w-full text-sm text-gray-500 hover:text-gray-700 py-2 transition-colors"
            >
              <ArrowLeft size={16} />
              تسجيل الخروج
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400">
          للمساعدة تواصل معنا — KhayatPro Support
        </p>
      </div>
    </div>
  )
}