'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { db, isBrowserOnline } from '@/lib/db'
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts'
import {
  Monitor,
  ShoppingBag,
  Users,
  Ruler,
  Scissors,
  Package,
  CreditCard,
  Settings,
  AlertTriangle,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Banknote,
  CheckCircle2,
  Gem,
} from 'lucide-react'
import { usePro } from '@/components/providers/ProProvider'

interface Order {
  id: string
  total_amount: number
  amount_paid: number
  remaining_amount: number
  status: string
  delivery_date?: string | null
  created_at: string
}

const appTiles = [
  {
    href: '/dashboard/caisse',
    title: 'نقطة البيع',
    subtitle: 'تسجيل طلبية جديدة',
    icon: Monitor,
    accent: 'from-amber-500/20 to-emerald-500/15 border-amber-500/30 text-amber-300',
    glow: 'group-hover:shadow-amber-500/15',
  },
  {
    href: '/dashboard/orders',
    title: 'الطلبات',
    subtitle: 'تتبع مراحل التفصيل',
    icon: ShoppingBag,
    accent: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300',
    glow: 'group-hover:shadow-emerald-500/15',
    badgeKey: 'activeOrders' as const,
  },
  {
    href: '/dashboard/customers',
    title: 'الزبناء',
    subtitle: 'قاعدة بيانات الزبناء',
    icon: Users,
    accent: 'from-sky-500/20 to-cyan-500/10 border-sky-500/30 text-sky-300',
    glow: 'group-hover:shadow-sky-500/15',
  },
  {
    href: '/dashboard/customers',
    title: 'سجل المقاسات',
    subtitle: 'قياسات الجلابة والقفطان',
    icon: Ruler,
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-300',
    glow: 'group-hover:shadow-amber-500/15',
  },
  {
    href: '/dashboard/services',
    title: 'الخدمات',
    subtitle: 'الموديلات والأثمنة',
    icon: Scissors,
    accent: 'from-violet-500/20 to-fuchsia-500/10 border-violet-500/30 text-violet-300',
    glow: 'group-hover:shadow-violet-500/15',
  },
  {
    href: '/dashboard/stock',
    title: 'المخزون',
    subtitle: 'الأثواب واللوازم',
    icon: Package,
    accent: 'from-teal-500/20 to-emerald-500/10 border-teal-500/30 text-teal-300',
    glow: 'group-hover:shadow-teal-500/15',
  },
  {
    href: '/dashboard/subscription',
    title: 'الاشتراك',
    subtitle: 'الباقة وتفعيل الحساب',
    icon: CreditCard,
    accent: 'from-amber-400/20 to-yellow-500/10 border-amber-400/30 text-amber-300',
    glow: 'group-hover:shadow-amber-400/15',
  },
  {
    href: '/dashboard/settings',
    title: 'الإعدادات',
    subtitle: 'معلومات المحل والفاتورة',
    icon: Settings,
    accent: 'from-slate-400/20 to-slate-500/10 border-slate-500/30 text-slate-200',
    glow: 'group-hover:shadow-slate-500/15',
  },
]

export default function DashboardPage() {
  const supabase = createClient()
  const { isPro, openUpgradeModal } = usePro()

  const [orders, setOrders] = useState<Order[]>([])
  const [shopName, setShopName] = useState('محلي')
  const [loading, setLoading] = useState(true)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [timeView, setTimeView] = useState<'week' | 'month'>('week')

  const loadOfflineOrders = async () => {
    try {
      const localOrders = await db.orders.toArray()
      const sortedOrders = [...localOrders].sort((a, b) =>
        String(b.created_at || '').localeCompare(String(a.created_at || ''))
      )
      setOrders(
        sortedOrders.map((o) => ({
          id: o.id,
          total_amount: Number(o.total_amount) || 0,
          amount_paid: Number(o.paid_amount) || 0,
          remaining_amount: Number(o.remaining_amount) || 0,
          status: o.status || 'pending',
          delivery_date: o.delivery_date || null,
          created_at: o.created_at,
        }))
      )
    } catch (_) {}
  }

  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true)

      if (!isBrowserOnline()) {
        await loadOfflineOrders()
        setLoading(false)
        return
      }

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          await loadOfflineOrders()
          setLoading(false)
          return
        }

        const { data: shop } = await supabase
          .from('shops')
          .select('id, name')
          .eq('owner_id', user.id)
          .single()

        if (shop) {
          setShopName(shop.name || 'محلي')
          const { data: ordersData } = await supabase
            .from('orders')
            .select('id, total_amount, amount_paid, remaining_amount, status, delivery_date, created_at')
            .eq('shop_id', shop.id)
            .order('created_at', { ascending: false })

          if (ordersData) {
            setOrders(ordersData)
          } else {
            await loadOfflineOrders()
          }
        } else {
          await loadOfflineOrders()
        }
      } catch (_) {
        await loadOfflineOrders()
      } finally {
        setLoading(false)
      }
    }

    void loadDashboardData()
  }, [supabase])

  const todayStr = new Date().toISOString().split('T')[0]
  const todayRevenue = orders
    .filter((o) => o.created_at?.startsWith(todayStr))
    .reduce((sum, o) => sum + (Number(o.amount_paid) || 0), 0)

  const activeOrders = orders.filter((o) => o.status !== 'delivered').length
  const urgentTodayCount = orders.filter((o) => {
    if (o.status === 'delivered' || !o.delivery_date) return false
    return o.delivery_date.slice(0, 10) <= todayStr
  }).length

  const readyOrDelivered = orders.filter(
    (o) => o.status === 'ready' || o.status === 'delivered'
  ).length
  const readyPct =
    orders.length > 0 ? Math.round((readyOrDelivered / orders.length) * 100) : 0
  const totalCredit = orders.reduce(
    (sum, o) => sum + (Number(o.remaining_amount) || 0),
    0
  )

  const handleTimeChange = (view: 'week' | 'month') => {
    if (view === 'month' && !isPro) {
      openUpgradeModal('التقارير المالية الشهرية')
      return
    }
    setTimeView(view)
  }

  const chartData = (() => {
    const countDays = timeView === 'week' ? 7 : 30
    const days: { label: string; revenue: number }[] = []

    for (let i = countDays - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().split('T')[0]
      const label = d.toLocaleDateString('ar-MA', { day: 'numeric', month: 'short' })
      const revenue = orders
        .filter((o) => o.created_at?.startsWith(key))
        .reduce((sum, o) => sum + (Number(o.amount_paid) || 0), 0)
      days.push({ label, revenue })
    }
    return days
  })()

  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col justify-start sm:justify-center py-2 sm:py-8 space-y-5 sm:space-y-8" dir="rtl">
      <div className="text-center space-y-1.5 sm:space-y-3">
        <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-amber-400/90">
          {shopName}
        </p>
        <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight">
          اختر القسم للبدء
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 sm:pt-1">
          {!loading && urgentTodayCount > 0 ? (
            <Link
              href="/dashboard/orders"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-amber-500/10 border border-amber-500/35 text-amber-300 text-[11px] sm:text-xs font-bold hover:bg-amber-500/20 transition-colors"
            >
              <AlertTriangle size={13} className="text-amber-400" />
              <span>{urgentTodayCount} طلبات عاجلة اليوم</span>
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-slate-300 text-[11px] sm:text-xs font-medium">
              <CheckCircle2 size={13} className="text-emerald-400" />
              <span>جميع المواعيد تحت السيطرة</span>
            </span>
          )}
        </div>
      </div>

      <div className="w-full max-w-4xl mx-auto grid grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5">
        {appTiles.map((tile) => {
          const Icon = tile.icon
          const badgeCount =
            tile.badgeKey === 'activeOrders' && !loading ? activeOrders : 0

          return (
            <Link
              key={tile.title}
              href={tile.href}
              className={`group relative flex flex-col items-center justify-center text-center p-3 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#0b1120]/80 backdrop-blur-xl border border-white/10 hover:border-amber-500/45 hover:bg-[#0f172a]/90 hover:-translate-y-1 shadow-lg ${tile.glow} transition-all duration-200`}
            >
              {badgeCount > 0 && (
                <span className="absolute top-2 left-2 sm:top-3.5 sm:left-3.5 min-w-[1.15rem] sm:min-w-[1.4rem] h-4 sm:h-5 px-1 sm:px-1.5 rounded-full bg-amber-500 text-slate-950 text-[10px] sm:text-[11px] font-black flex items-center justify-center">
                  {badgeCount}
                </span>
              )}

              <div
                className={`w-12 h-12 sm:w-18 sm:h-18 rounded-xl sm:rounded-2xl bg-gradient-to-br ${tile.accent} border flex items-center justify-center mb-2 sm:mb-3.5 group-hover:scale-105 transition-transform duration-200`}
              >
                <Icon className="w-6 h-6 sm:w-[30px] sm:h-[30px]" strokeWidth={1.7} />
              </div>

              <span className="text-xs sm:text-base font-extrabold text-white group-hover:text-amber-200 transition-colors leading-tight">
                {tile.title}
              </span>
              <span className="hidden sm:block text-[11px] text-slate-400 mt-1 leading-snug">
                {tile.subtitle}
              </span>
            </Link>
          )
        })}
      </div>

      <div className="w-full max-w-4xl mx-auto space-y-4">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowAnalytics((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-bold text-slate-300 transition-colors"
          >
            <TrendingUp size={15} className="text-amber-400" />
            <span>{showAnalytics ? 'إخفاء الملخص المالي' : 'عرض الملخص المالي لليوم'}</span>
            {showAnalytics ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {showAnalytics && (
          <div className="rounded-3xl bg-[#0b1120]/85 backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>مداخيل اليوم</span>
                  <Banknote size={15} className="text-emerald-400" />
                </div>
                <p className="text-lg sm:text-xl font-black text-white mt-2">
                  {todayRevenue.toFixed(0)} <span className="text-xs font-semibold text-slate-400">د.م</span>
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>الطلبات الجارية</span>
                  <ShoppingBag size={15} className="text-amber-400" />
                </div>
                <p className="text-lg sm:text-xl font-black text-white mt-2">
                  {activeOrders}
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>نسبة الجاهزية</span>
                  <CheckCircle2 size={15} className="text-sky-400" />
                </div>
                <p className="text-lg sm:text-xl font-black text-white mt-2">
                  {readyPct}%
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>الباقي لدى الزبناء</span>
                  <CreditCard size={15} className="text-rose-400" />
                </div>
                <p className="text-lg sm:text-xl font-black text-rose-300 mt-2">
                  {totalCredit.toFixed(0)} <span className="text-xs font-semibold text-slate-400">د.م</span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">تطور المداخيل</span>
              <div className="flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => handleTimeChange('week')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    timeView === 'week'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  7 أيام
                </button>
                <button
                  type="button"
                  onClick={() => handleTimeChange('month')}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    timeView === 'month'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>30 يوماً</span>
                  {!isPro && <Gem size={11} className="text-amber-400" />}
                </button>
              </div>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="khayatRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d97706" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#khayatRev)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}