import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Header from '@/components/layout/Header'
import WelcomeAudio from '@/components/layout/WelcomeAudio'
import { ProProvider } from '@/components/providers/ProProvider'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  let user: Awaited<ReturnType<typeof supabase.auth.getUser>>['data']['user'] = null
  let authNetworkError = false

  try {
    const { data, error } = await supabase.auth.getUser()

    if (error) {
      const msg = error.message.toLowerCase()
      if (
        msg.includes('fetch') ||
        msg.includes('network') ||
        msg.includes('failed')
      ) {
        authNetworkError = true
      }
    }
    user = data?.user ?? null
  } catch (_) {
    authNetworkError = true
  }

  // إذا لم يكن هناك مستخدم ولم يكن هناك خطأ شبكة، ارجع إلى صفحة الدخول
  if (!user && !authNetworkError) {
    redirect('/login')
  }

  const isSuperAdmin = Boolean(
    user?.email &&
      process.env.NEXT_PUBLIC_ADMIN_EMAIL &&
      user.email.toLowerCase() === process.env.NEXT_PUBLIC_ADMIN_EMAIL.toLowerCase()
  )

  let shop: { id: string; name: string; theme_color: string | null } | null = null

  if (user) {
    try {
      const { data: shopData } = await supabase
        .from('shops')
        .select('id, name, theme_color')
        .eq('owner_id', user.id)
        .single()
      shop = shopData
    } catch (_) {
      shop = null
    }
  }

  // إذا كان المستخدم موجوداً ولا يوجد محل ولم يكن هناك خطأ شبكة، ارجع إلى صفحة الدخول
  if (user && !shop && !authNetworkError) {
    redirect('/login')
  }

  const effectiveShop = shop ?? {
    id: 'offline-shop',
    name: user?.user_metadata?.shop_name || 'محلي (وضع Offline)',
    theme_color: null,
  }

  let subscriptionStatus = 'trial'
  let planType = 'monthly'
  let isPro = true
  let daysLeft: number | null = null

  if (isSuperAdmin) {
    subscriptionStatus = 'active'
    planType = 'yearly'
    isPro = true
  } else if (shop && !authNetworkError) {
    try {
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
    } catch (_) {
      subscriptionStatus = 'trial'
      isPro = true
    }
  }

  return (
    <ProProvider
      isPro={isPro}
      status={subscriptionStatus}
      daysLeft={daysLeft}
      shopName={effectiveShop.name}
    >
      <div className="min-h-screen bg-[#020617] text-slate-100 overflow-x-hidden flex flex-col relative">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(217,119,6,0.09),_transparent_55%)]"
        />
        <WelcomeAudio />
        <div className="relative z-10 flex min-h-screen min-w-0 flex-col">
          <Header
            shopName={effectiveShop.name}
            subscriptionStatus={subscriptionStatus}
            shopId={effectiveShop.id}
            initialPlanType={planType}
          />
          <main className="min-w-0 flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </ProProvider>
  )
}