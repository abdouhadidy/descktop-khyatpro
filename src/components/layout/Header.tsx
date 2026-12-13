'use client'

import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Bell,
  Store,
  X,
  MessageSquare,
  Gem,
  Scissors,
  LayoutGrid,
  LogOut,
  ShieldCheck,
  Monitor,
  ShoppingBag,
  Users,
  Package,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { usePro } from '@/components/providers/ProProvider'
import {
  flushSyncQueue,
  getPendingSyncCount,
  isBrowserOnline,
  pullInitialDataFromSupabase,
} from '@/lib/db'

interface HeaderProps {
  shopName: string
  subscriptionStatus: string
  shopId: string
  initialPlanType: string
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'الرئيسية',
  '/dashboard/caisse': 'نقطة البيع',
  '/dashboard/orders': 'الطلبات',
  '/dashboard/customers': 'الزبناء والمقاسات',
  '/dashboard/services': 'الخدمات والأسعار',
  '/dashboard/stock': 'المخزون',
  '/dashboard/subscription': 'الاشتراك',
  '/dashboard/settings': 'الإعدادات',
  '/dashboard/admin-control': 'لوحة الإدارة',
}

const quickSwitchLinks = [
  { href: '/dashboard/caisse', label: 'نقطة البيع', icon: Monitor },
  { href: '/dashboard/orders', label: 'الطلبات', icon: ShoppingBag },
  { href: '/dashboard/customers', label: 'الزبناء', icon: Users },
  { href: '/dashboard/stock', label: 'المخزون', icon: Package },
]

const planNames: Record<string, string> = {
  lifetime: 'مدى الحياة',
  monthly: 'شهري Pro',
  yearly: 'سنوي Pro',
  pro: 'Pro',
  free: 'باقة مجانية',
}

const statusConfig: Record<string, { label: string; chip: string; dot: string }> = {
  trial: {
    label: 'فترة تجريبية',
    chip: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  free: {
    label: 'باقة مجانية',
    chip: 'bg-slate-800/90 text-slate-300 border-slate-700',
    dot: 'bg-slate-400',
  },
  active: {
    label: 'Pro نشط',
    chip: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  expired: {
    label: 'باقة مجانية',
    chip: 'bg-slate-800/90 text-slate-300 border-slate-700',
    dot: 'bg-slate-400',
  },
  pending_approval: {
    label: 'انتظار التفعيل',
    chip: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
  },
}

export default function Header({
  shopName,
  subscriptionStatus,
  shopId,
  initialPlanType,
}: HeaderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { isPro, openUpgradeModal } = usePro()

  const isHome = pathname === '/dashboard'
  const title = pageTitles[pathname] || 'خياط برو'
  const [notifications, setNotifications] = useState<any[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)

  const [currentStatus, setCurrentStatus] = useState(subscriptionStatus)
  const [currentPlan, setCurrentPlan] = useState(initialPlanType)
  const [isOnline, setIsOnline] = useState<boolean>(true)
  const [pendingSync, setPendingSync] = useState<number>(0)
  const [isSyncingNow, setIsSyncingNow] = useState<boolean>(false)

  const refreshSyncStatus = async () => {
    setIsOnline(isBrowserOnline())
    try {
      const count = await getPendingSyncCount()
      setPendingSync(count)
    } catch (_) {}
  }

  const handleManualSync = async () => {
    if (!isBrowserOnline() || isSyncingNow) return
    setIsSyncingNow(true)
    try {
      if (shopId && shopId !== 'offline-shop') {
        await pullInitialDataFromSupabase(shopId)
      }
      await flushSyncQueue()
    } finally {
      await refreshSyncStatus()
      setIsSyncingNow(false)
      router.refresh()
    }
  }

  useEffect(() => {
    void refreshSyncStatus()

    const handleOnline = async () => {
      setIsOnline(true)
      if (shopId && shopId !== 'offline-shop') {
        await pullInitialDataFromSupabase(shopId)
      }
      await flushSyncQueue()
      await refreshSyncStatus()
      router.refresh()
    }

    const handleOffline = () => {
      setIsOnline(false)
      void refreshSyncStatus()
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    const syncPoll = setInterval(() => {
      void refreshSyncStatus()
      if (isBrowserOnline()) {
        void flushSyncQueue().then(() => refreshSyncStatus())
      }
    }, 15000)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearInterval(syncPoll)
    }
  }, [shopId, router])

  useEffect(() => {
    if (!shopId || !isBrowserOnline()) return

    const subscriptionChannel = supabase
      .channel(`realtime-sub-${shopId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'subscriptions',
          filter: `shop_id=eq.${shopId}`,
        },
        (payload: any) => {
          setCurrentStatus(payload.new.status)
          setCurrentPlan(payload.new.plan_type)
          fetchNotifications()
          router.refresh()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(subscriptionChannel)
    }
  }, [shopId, supabase, router, isOnline])

  useEffect(() => {
    const syncSubscriptionState = async () => {
      if (!isBrowserOnline()) return
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user && user.email === process.env.NEXT_PUBLIC_ADMIN_EMAIL) {
          setIsSuperAdmin(true)
          setCurrentStatus('active')
          return
        }

        if (!shopId) return

        const { data: subData } = await supabase
          .from('subscriptions')
          .select('status, end_date, plan_type')
          .eq('shop_id', shopId)
          .maybeSingle()

        if (subData) {
          const now = new Date()
          const endDate = subData.end_date ? new Date(subData.end_date) : null
          const isExpiredDate = Boolean(endDate && now > endDate)

          if (
            subData.status === 'free' ||
            subData.status === 'expired' ||
            (subData.status === 'trial' && isExpiredDate) ||
            (subData.status === 'active' && isExpiredDate)
          ) {
            setCurrentStatus('free')
          } else {
            setCurrentStatus(subData.status)
            setCurrentPlan(subData.plan_type || 'monthly')
          }
        }
      } catch (err) {
        console.error('Error in subscription check:', err)
      }
    }

    syncSubscriptionState()
  }, [shopId, supabase, isOnline])

  const syncAutoNotifications = async () => {
    if (!shopId || !isBrowserOnline()) return
    try {
      const todayStr = new Date().toISOString().split('T')[0]
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

      const [{ data: activeOrders }, { data: existingNotifs }] = await Promise.all([
        supabase
          .from('orders')
          .select('id, order_number, customer_name, status, delivery_date, created_at')
          .eq('shop_id', shopId)
          .neq('status', 'delivered'),
        supabase
          .from('notifications')
          .select('order_id, type')
          .eq('shop_id', shopId)
          .not('order_id', 'is', null),
      ])

      const existingKeys = new Set(
        (existingNotifs || []).map((n: any) => `${n.order_id}:${n.type}`)
      )

      const toInsert: any[] = []

      ;(activeOrders || []).forEach((order: any) => {
        const ordNum = order.order_number
          ? `#${String(order.order_number).padStart(3, '0')}`
          : `#${order.id.slice(-5).toUpperCase()}`

        if (order.delivery_date && String(order.delivery_date).startsWith(todayStr)) {
          const key = `${order.id}:delivery_today`
          if (!existingKeys.has(key)) {
            toInsert.push({
              shop_id: shopId,
              order_id: order.id,
              type: 'delivery_today',
              title: `موعد تسليم اليوم (${ordNum})`,
              message: `طلبية الزبون "${order.customer_name}" مبرمجة للتسليم اليوم.`,
              is_read: false,
            })
            existingKeys.add(key)
          }
        }

        if (order.status === 'ready' && order.created_at) {
          const created = new Date(order.created_at)
          if (created < sevenDaysAgo) {
            const key = `${order.id}:forgotten_items`
            if (!existingKeys.has(key)) {
              toInsert.push({
                shop_id: shopId,
                order_id: order.id,
                type: 'forgotten_items',
                title: `طلبية جاهزة لم تُستلم (${ordNum})`,
                message: `طلبية الزبون "${order.customer_name}" جاهزة منذ أكثر من 7 أيام ولم تُستلم بعد.`,
                is_read: false,
              })
              existingKeys.add(key)
            }
          }
        }
      })

      if (toInsert.length > 0) {
        await supabase.from('notifications').insert(toInsert)
      }
    } catch (err) {
      console.error('Error syncing auto notifications:', err)
    }
  }

  const fetchNotifications = async () => {
    if (!shopId || !isBrowserOnline()) return
    try {
      const { data: notifs } = await supabase
        .from('notifications')
        .select(
          '*, orders(customer_phone, order_number, total_amount, remaining_amount, customer_name)'
        )
        .eq('shop_id', shopId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })

      setNotifications(notifs || [])
    } catch (err) {
      console.error('Error fetching notifications:', err)
    }
  }

  useEffect(() => {
    const initNotifications = async () => {
      await syncAutoNotifications()
      await fetchNotifications()
    }
    initNotifications()

    const interval = setInterval(async () => {
      await syncAutoNotifications()
      await fetchNotifications()
    }, 5 * 60 * 1000)

    return () => clearInterval(interval)
  }, [shopId, isOnline])

  const markAsRead = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)

    if (!error) {
      setNotifications((prev) => prev.filter((n) => n.id !== id))
    }
  }

  const sendWhatsAppReminder = (notif: any) => {
    if (!isPro) {
      setIsOpen(false)
      openUpgradeModal('إشعارات وتذكير الواتساب')
      return
    }

    const order = notif.orders
    if (!order) return

    let cleanPhone = order.customer_phone?.replace(/\s+/g, '') || ''
    if (!cleanPhone) {
      alert('رقم هاتف الزبون غير متوفر.')
      return
    }
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '212' + cleanPhone.substring(1)
    }

    let msg = ''
    if (notif.type === 'forgotten_items') {
      const creditText =
        order.remaining_amount > 0
          ? `\nالباقي المستحق: ${Number(order.remaining_amount).toFixed(2)} د.م`
          : ''
      msg = `السلام عليكم ${order.customer_name}\n\nمعكم محل خياطة ${shopName}. نود تذكيركم بأن طلبيتكم رقم #${String(
        order.order_number
      ).padStart(3, '0')} جاهزة للاستلام.${creditText}\n\nنرجو تفضلكم باستلامها في أقرب وقت. شكراً لكم.`
    } else {
      msg = `السلام عليكم ${order.customer_name}\n\nمعكم محل خياطة ${shopName}. نذكركم بأن موعد استلام طلبيتكم رقم #${String(
        order.order_number
      ).padStart(3, '0')} هو اليوم إن شاء الله. مرحباً بكم.`
    }

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch (_) {}
    router.push('/login')
    router.refresh()
  }

  const status = statusConfig[currentStatus] || statusConfig['free']
  const displayPlanName = currentStatus === 'active' ? planNames[currentPlan] : null

  return (
    <header
      className="sticky top-0 z-30 bg-[#020617]/80 backdrop-blur-xl border-b border-white/10"
      dir="rtl"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-emerald-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
              <Scissors size={18} />
            </div>
            <div className="hidden sm:block">
              <span className="text-sm font-black tracking-tight text-white block leading-none">
                خياط برو
              </span>
              <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-1 truncate max-w-[140px]">
                <Store size={10} className="text-amber-400 shrink-0" />
                {shopName}
              </span>
            </div>
          </Link>

          {!isHome && (
            <>
              <span className="h-5 w-px bg-white/10 hidden sm:block" />
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-colors shrink-0"
                title="العودة إلى واجهة الأيقونات"
              >
                <LayoutGrid size={14} className="text-amber-400" />
                <span className="hidden md:inline">التطبيقات</span>
              </Link>
              <h1 className="text-sm sm:text-base font-extrabold text-white truncate">
                {title}
              </h1>
            </>
          )}
        </div>

        {!isHome && (
          <nav className="hidden xl:flex items-center gap-1 bg-white/[0.03] border border-white/10 rounded-2xl p-1">
            {quickSwitchLinks.map((item) => {
              const Icon = item.icon
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        )}

        <div className="flex items-center gap-2 relative shrink-0">
          <button
            type="button"
            onClick={handleManualSync}
            disabled={!isOnline || isSyncingNow}
            title={
              isOnline
                ? 'مزامنة البيانات المحلية مع السحابة'
                : 'وضع Offline — العمليات محفوظة محلياً'
            }
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1.5 rounded-xl border transition-all ${
              !isOnline
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                : pendingSync > 0
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25 cursor-pointer'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
            }`}
          >
            {isSyncingNow ? (
              <RefreshCw size={12} className="animate-spin" />
            ) : isOnline ? (
              <Wifi size={12} />
            ) : (
              <WifiOff size={12} />
            )}
            <span>
              {!isOnline
                ? 'Offline'
                : pendingSync > 0
                ? `مزامنة (${pendingSync})`
                : 'متصل'}
            </span>
          </button>

          {!isPro && (
            <Link
              href="/dashboard/subscription"
              className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 transition-all"
            >
              <Gem size={12} className="text-amber-400" />
              <span className="hidden sm:inline">ترقية Pro</span>
            </Link>
          )}

          <span
            className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border ${status.chip}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {displayPlanName || status.label}
          </span>

          {isSuperAdmin && (
            <Link
              href="/dashboard/admin-control"
              className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-amber-300 hover:border-amber-500/40 transition-colors"
              title="لوحة الإدارة"
            >
              <ShieldCheck size={17} />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:border-amber-500/40 hover:text-amber-300 transition-colors relative"
            aria-label="الإشعارات"
          >
            <Bell size={17} strokeWidth={1.8} />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 left-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-[#020617] animate-pulse" />
            )}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-rose-400 hover:border-rose-500/35 transition-colors"
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
          >
            <LogOut size={16} />
          </button>

          {isOpen && (
            <div className="absolute left-0 top-11 w-[min(20rem,calc(100vw-1.5rem))] bg-[#0b1120] rounded-2xl border border-white/15 shadow-2xl py-2 z-50">
              <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between">
                <span className="font-bold text-xs text-white">
                  التنبيهات الحالية ({notifications.length})
                </span>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-white/10">
                {notifications.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400">
                    لا توجد تنبيهات حالياً
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="p-3 space-y-2">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <span
                            className={`font-bold text-xs ${
                              n.type === 'delivery_today'
                                ? 'text-amber-300'
                                : n.type === 'system_alert'
                                ? 'text-emerald-300'
                                : 'text-rose-400'
                            }`}
                          >
                            {n.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => markAsRead(n.id)}
                            className="text-[10px] text-slate-400 hover:text-amber-300 underline shrink-0"
                          >
                            إخفاء
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                          {n.message}
                        </p>
                      </div>

                      {n.orders && (
                        <button
                          type="button"
                          onClick={() => sendWhatsAppReminder(n)}
                          className={`w-full flex items-center justify-center gap-1.5 text-white text-[10px] font-bold py-1.5 rounded-lg ${
                            n.type === 'delivery_today'
                              ? 'bg-amber-600 hover:bg-amber-500'
                              : 'bg-emerald-600 hover:bg-emerald-500'
                          }`}
                        >
                          <MessageSquare size={12} />
                          <span>
                            {n.type === 'delivery_today'
                              ? 'تذكير بموعد اليوم'
                              : 'تذكير عبر واتساب'}
                          </span>
                          {!isPro && <Gem size={11} className="text-amber-300" />}
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}