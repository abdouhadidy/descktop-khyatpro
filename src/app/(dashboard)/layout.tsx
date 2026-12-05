import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import WelcomeAudio from '@/components/layout/WelcomeAudio'
import { ProProvider } from '@/components/providers/ProProvider'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // 1. التحقق من المستخدم
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 🛡️ تشيك صارم بالبريد الإلكتروني ديريكت للـ Superadmin
  const isSuperAdmin = user.email === process.env.NEXT_PUBLIC_ADMIN_EMAIL

  // 2. جلب بيانات المحل
  const { data: shop } = await supabase
    .from('shops')
    .select('id, name, theme_color')
    .eq('owner_id', user.id)
    .single()

  if (!shop) redirect('/login')

  let subscriptionStatus = 'trial'
  let planType = 'monthly'
  let isPro = false
  let daysLeft: number | null = null

  if (isSuperAdmin) {
    subscriptionStatus = 'active'
    planType = 'yearly'
    isPro = true
  } else {
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('status, plan_type, end_date')
      .eq('shop_id', shop.id)
      .maybeSingle()

    const rawStatus = subscription?.status || 'trial'
    const endDate = subscription?.end_date ? new Date(subscription.end_date) : null
    const now = new Date()
    const isNotExpired = !endDate || endDate > now

    isPro = (rawStatus === 'active' || rawStatus === 'trial') && isNotExpired
    subscriptionStatus = isPro ? rawStatus : 'free'
    planType = subscription?.plan_type || 'monthly'

    if (endDate && endDate > now) {
      daysLeft = Math.ceil(
        (endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      )
    } else if (!isPro) {
      daysLeft = 0
    }
  }

  return (
    <ProProvider
      isPro={isPro}
      status={subscriptionStatus}
      daysLeft={daysLeft}
      shopName={shop.name}
    >
      <div className="min-h-screen bg-[#090D0B] text-slate-100 overflow-x-hidden">
        <WelcomeAudio />
        <Sidebar />
        <div className="lg:mr-64 flex min-h-screen min-w-0 flex-col transition-all duration-300">
          <Header
            shopName={shop.name}
            subscriptionStatus={subscriptionStatus}
            shopId={shop.id}
            initialPlanType={planType}
          />
          <main className="min-w-0 flex-1 p-3 sm:p-4 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </ProProvider>
  )
}
