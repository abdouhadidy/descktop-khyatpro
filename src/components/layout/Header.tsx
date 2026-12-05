'use client'

import { useState, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Bell, Store, X, MessageSquare, Gem, Menu } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { usePro } from '@/components/providers/ProProvider'

interface HeaderProps {
  shopName: string
  subscriptionStatus: string
  shopId: string
  initialPlanType: string
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'الرئيسية',
  '/dashboard/caisse': 'الكاشيغ',
  '/dashboard/orders': 'الطلبات',
  '/dashboard/customers': 'الزبناء',
  '/dashboard/services': 'الخدمات والأسعار',
  '/dashboard/stock': 'المخزون',
  '/dashboard/subscription': 'الاشتراك',
  '/dashboard/settings': 'الإعدادات',
  '/dashboard/admin-control': 'لوحة السوبر أدمن 🛡️',
}

const planNames: Record<string, string> = {
  lifetime: 'مدى الحياة 👑',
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
    chip: 'bg-slate-800/90 text-slate-300 border-emerald-900/60',
    dot: 'bg-slate-400',
  },
  active: {
    label: 'Pro نشط',
    chip: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  expired: {
    label: 'باقة مجانية',
    chip: 'bg-slate-800/90 text-slate-300 border-emerald-900/60',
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
  const { isPro, openUpgradeModal, setSidebarOpen } = usePro()

  const title = pageTitles[pathname] || 'KhayatPro'
  const [notifications, setNotifications] = useState<any[]>([])
  const [isOpen, setIsOpen] = useState(false)

  const [currentStatus, setCurrentStatus] = useState(subscriptionStatus)
  const [currentPlan, setCurrentPlan] = useState(initialPlanType)

  // 🔄 Real-Time Listener لتحديث حالة الاشتراك والباقة فالحين
  useEffect(() => {
    if (!shopId) return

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
  }, [shopId, supabase, router])

  // ✅ فحص حالة الاشتراك بلا حظر (ملي كتسالي الـ 7 أيام كيهبط لـ free فقط)
  useEffect(() => {
    const syncSubscriptionState = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user && user.email === process.env.NEXT_PUBLIC_ADMIN_EMAIL) {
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
  }, [shopId, supabase])

  // 🤖 توليد إشعارات موعد التسليم والسلعة المنسية تلقائياً بلا تكرار
  const syncAutoNotifications = async () => {
    if (!shopId) return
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

        // 1) موعد التسليم اليوم
        if (order.delivery_date && String(order.delivery_date).startsWith(todayStr)) {
          const key = `${order.id}:delivery_today`
          if (!existingKeys.has(key)) {
            toInsert.push({
              shop_id: shopId,
              order_id: order.id,
              type: 'delivery_today',
              title: `📅 موعد تسليم اليوم (${ordNum})`,
              message: `طلبية الزبون "${order.customer_name}" مبرمجة للتسليم اليوم.`,
              is_read: false,
            })
            existingKeys.add(key)
          }
        }

        // 2) سلعة منسية (جاهزة وفات عليها 7 أيام)
        if (order.status === 'ready' && order.created_at) {
          const created = new Date(order.created_at)
          if (created < sevenDaysAgo) {
            const key = `${order.id}:forgotten_items`
            if (!existingKeys.has(key)) {
              toInsert.push({
                shop_id: shopId,
                order_id: order.id,
                type: 'forgotten_items',
                title: `⏰ سلعة منسية فالمحل (${ordNum})`,
                message: `طلبية الزبون "${order.customer_name}" جاهزة منذ أكثر من 7 أيام ولم تستلم بعد.`,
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

  // 🔔 جلب الإشعارات
  const fetchNotifications = async () => {
    if (!shopId) return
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
  }, [shopId])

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
      alert('رقم هاتف الزبون غير متوفر!')
      return
    }
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '212' + cleanPhone.substring(1)
    }

    let msg = ''
    if (notif.type === 'forgotten_items') {
      const creditText =
        order.remaining_amount > 0
          ? `\n💰 الباقي المستحق: ${Number(order.remaining_amount).toFixed(2)} د.م`
          : ''
      msg = `السلام عليكم ${order.customer_name} 🌸\n\nمعاك محل خياطة ${shopName}. نود تذكيركم بأن أمانتكم (الطلب رقم #${String(
        order.order_number
      ).padStart(3, '0')}) جاهزة للاستلام. ${creditText}\n\nنرجو منكم تفضلكم باستلامها في أقرب وقت لضيق المساحة بالمحل. شكراً لكم! ✨`
    } else {
      msg = `السلام عليكم ${order.customer_name} 🌸\n\nمعاك محل خياطة ${shopName}. نذكركم بأن موعد استلام طلبيتك رقم (#${String(
        order.order_number
      ).padStart(3, '0')}) هو اليوم إن شاء الله. الملابس ف الطور النهائي وغاتكون واجدة ف الموعد. مرحبا بك! ✨`
    }

    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  const status = statusConfig[currentStatus] || statusConfig['free']
  const displayPlanName = currentStatus === 'active' ? planNames[currentPlan] : null

  return (
    <header
      className="sticky top-0 z-20 bg-[#090D0B]/90 backdrop-blur-md border-b border-amber-500/15 px-3 sm:px-4 lg:px-8 py-3 lg:py-4 flex items-center justify-between gap-3"
      dir="rtl"
    >
      {/* زر القائمة فالهاتف + العنوان + اسم المحل */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden w-9 h-9 rounded-xl bg-[#101714] border border-emerald-950/70 flex items-center justify-center text-amber-300 hover:border-amber-500/40 shrink-0"
          aria-label="فتح القائمة"
        >
          <Menu size={19} />
        </button>

        <div className="min-w-0 flex-1">
          <h2 className="text-base lg:text-lg font-extrabold text-white leading-tight truncate">
            {title}
          </h2>
          <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
            <Store size={12} className="text-amber-400 shrink-0" />
            <span className="text-xs text-slate-400 truncate">{shopName}</span>
            {displayPlanName && (
              <span className="shrink-0 text-[10px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded-md">
                {displayPlanName}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 relative shrink-0">
        {!isPro && (
          <Link
            href="/dashboard/subscription"
            className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400/20 to-yellow-500/20 text-amber-300 border border-amber-400/40 hover:from-amber-400/30 hover:to-yellow-500/30 transition-all shrink-0"
          >
            <Gem size={12} className="text-amber-400" />
            <span className="hidden sm:inline">ترقية Pro</span>
            <span className="sm:hidden">Pro</span>
          </Link>
        )}

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-full border ${status.chip}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>

        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-9 h-9 rounded-xl bg-[#101714] border border-emerald-950/70 flex items-center justify-center text-slate-400 hover:border-amber-500/40 hover:text-amber-300 transition-colors relative"
        >
          <Bell size={18} strokeWidth={1.8} />
          {notifications.length > 0 && (
            <span className="absolute top-1 left-1 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-[#090D0B] animate-pulse" />
          )}
        </button>

        {isOpen && (
          <div className="absolute left-0 top-11 w-[min(20rem,calc(100vw-1.5rem))] bg-[#090D0B] rounded-2xl border border-amber-500/25 shadow-2xl py-2 z-50">
            <div className="px-4 py-2 border-b border-emerald-950/70 flex items-center justify-between">
              <span className="font-bold text-xs text-white">
                التنبيهات الحالية ({notifications.length})
              </span>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/70">
              {notifications.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  لا توجد تنبيهات حالياً ✨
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
                            ? 'تذكير بموعد اليوم 📅'
                            : 'تذكير سريع بالواتساب 💬'}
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
    </header>
  )
}
