'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
} from 'recharts'
import {
  Banknote,
  ShoppingBag,
  CheckCircle2,
  CreditCard,
  Sparkles,
  Monitor,
  ClipboardList,
  TrendingUp,
  BarChart2,
  Gem,
} from 'lucide-react'
import { usePro } from '@/components/providers/ProProvider'

interface OrderItem {
  id: string
  service_name?: string
  service_type?: string
  quantity: number
  price: number
}

interface Order {
  id: string
  total_amount: number
  amount_paid: number
  remaining_amount: number
  status: string
  created_at: string
  order_items?: OrderItem[]
}

export default function DashboardPage() {
  const supabase = createClient()
  const { isPro, openUpgradeModal } = usePro()

  const [orders, setOrders] = useState<Order[]>([])
  const [shopName, setShopName] = useState('محلي')
  const [loading, setLoading] = useState(true)
  const [timeView, setTimeView] = useState<'day' | 'week' | 'month' | 'year'>('week')

  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true)
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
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
          .select('*, order_items(*)')
          .eq('shop_id', shop.id)
          .order('created_at', { ascending: false })

        if (ordersData) setOrders(ordersData)
      }
      setLoading(false)
    }

    loadDashboardData()
  }, [supabase])

  const todayStr = new Date().toISOString().split('T')[0]
  const todayRevenue = orders
    .filter((o) => o.created_at?.startsWith(todayStr))
    .reduce((sum, o) => sum + (Number(o.amount_paid) || 0), 0)

  const totalOrders = orders.length
  const activeOrders = orders.filter((o) => o.status !== 'delivered').length
  const readyOrDelivered = orders.filter(
    (o) => o.status === 'ready' || o.status === 'delivered'
  ).length
  const readyPct =
    totalOrders > 0 ? Math.round((readyOrDelivered / totalOrders) * 100) : 0
  const totalCredit = orders.reduce(
    (sum, o) => sum + (Number(o.remaining_amount) || 0),
    0
  )

  const handleTimeChange = (view: 'day' | 'week' | 'month' | 'year') => {
    if ((view === 'month' || view === 'year') && !isPro) {
      openUpgradeModal('التقارير المالية الشهرية والسنوية')
      return
    }
    setTimeView(view)
  }

  // تجهيز بيانات الرسم البياني لآخر 7 أيام أو حسب الاختيار
  const chartData = (() => {
    const daysMap = new Map<string, { label: string; revenue: number; count: number }>()
    const countDays = timeView === 'day' ? 1 : timeView === 'week' ? 7 : timeView === 'month' ? 30 : 12

    if (timeView === 'year') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date()
        d.setMonth(d.getMonth() - i)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        const label = d.toLocaleDateString('ar-MA', { month: 'short' })
        daysMap.set(key, { label, revenue: 0, count: 0 })
      }
      orders.forEach((o) => {
        const key = o.created_at?.slice(0, 7)
        if (key && daysMap.has(key)) {
          const entry = daysMap.get(key)!
          entry.revenue += Number(o.amount_paid) || 0
          entry.count += 1
        }
      })
    } else {
      for (let i = countDays - 1; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const key = d.toISOString().split('T')[0]
        const label = d.toLocaleDateString('ar-MA', {
          day: '2-digit',
          month: '2-digit',
        })
        daysMap.set(key, { label, revenue: 0, count: 0 })
      }
      orders.forEach((o) => {
        const key = o.created_at?.split('T')[0]
        if (key && daysMap.has(key)) {
          const entry = daysMap.get(key)!
          entry.revenue += Number(o.amount_paid) || 0
          entry.count += 1
        }
      })
    }

    return Array.from(daysMap.values())
  })()

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-slate-400">
        جاري تحميل لوحة التحكم...
      </div>
    )
  }

  return (
    <div className="space-y-5 w-full min-w-0 text-slate-100" dir="rtl">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#090D0B] via-[#101714] to-[#082F49] border border-amber-500/25 p-5 sm:p-7 shadow-xl shadow-cyan-950/20">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#101714]/80 border border-amber-500/30 text-[11px] font-semibold text-amber-300 mb-3">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>TASBIN OS • لوحة التحليل المباشر</span>
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 flex-wrap">
          <span>أهلاً بك في</span>
          <span className="text-amber-400">{shopName}</span>
          <Sparkles size={20} className="text-amber-400" />
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-xl leading-relaxed">
          نظرة شاملة على مداخيل اليوم، تطور المبيعات، وحالة الملابس داخل المحل.
        </p>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/dashboard/caisse"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-cyan-400 hover:to-blue-500 shadow-lg shadow-cyan-950/40 transition-all"
          >
            <Monitor size={16} />
            <span>فتح نقطة البيع</span>
          </Link>

          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-slate-200 bg-[#101714]/80 hover:bg-slate-800 border border-emerald-900/60 transition-all"
          >
            <ClipboardList size={16} className="text-amber-400" />
            <span>إدارة الطلبات</span>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#090D0B]/90 border border-emerald-500/25 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              اليوم
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center">
              <Banknote size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-400">مدخول اليوم</p>
          <p className="text-lg sm:text-xl font-black text-white mt-1 font-mono">
            {todayRevenue.toFixed(2)}{' '}
            <span className="text-xs font-normal text-slate-400">د.م</span>
          </p>
        </div>

        <div className="bg-[#090D0B]/90 border border-amber-500/25 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {activeOrders} نشط
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
              <ShoppingBag size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-400">إجمالي الطلبات</p>
          <p className="text-lg sm:text-xl font-black text-white mt-1 font-mono">
            {totalOrders}
          </p>
        </div>

        <div className="bg-[#090D0B]/90 border border-indigo-500/25 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              {readyPct}%
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-400">جاهز / مسلم</p>
          <p className="text-lg sm:text-xl font-black text-white mt-1 font-mono">
            {readyOrDelivered}
          </p>
        </div>

        <div className="bg-[#090D0B]/90 border border-rose-500/25 rounded-2xl p-4 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
              كريديت
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-300 flex items-center justify-center">
              <CreditCard size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-400">الديون المتبقية</p>
          <p className="text-lg sm:text-xl font-black text-rose-400 mt-1 font-mono">
            {totalCredit.toFixed(2)}{' '}
            <span className="text-xs font-normal text-rose-300/70">د.م</span>
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="bg-[#090D0B]/90 border border-amber-500/20 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center shrink-0">
              <BarChart2 size={18} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                تحليل المبيعات والمداخيل
              </h3>
              <p className="text-[11px] text-slate-400">
                متابعة تطور الأرباح والطلبيات
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'day', label: 'اليوم', pro: false },
                { key: 'week', label: 'الأسبوع', pro: false },
                { key: 'month', label: 'الشهر', pro: true },
                { key: 'year', label: 'السنة', pro: true },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTimeChange(tab.key)}
                className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl border transition-all ${
                  timeView === tab.key
                    ? 'bg-gradient-to-r from-amber-500 to-emerald-600 text-white border-amber-400/40'
                    : 'bg-[#101714] text-slate-300 border-emerald-950/70 hover:border-amber-500/35'
                }`}
              >
                <span>{tab.label}</span>
                {tab.pro && !isPro && (
                  <Gem size={11} className="text-amber-400 fill-amber-400/25" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#101714]/60 border border-emerald-950/70 rounded-2xl p-4">
            <p className="text-xs font-bold text-amber-300 mb-3 flex items-center gap-1.5">
              <TrendingUp size={14} />
              <span>تطور المداخيل (د.م)</span>
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090D0B',
                      borderColor: '#f59e0b',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#fbbf24"
                    strokeWidth={2.5}
                    fill="url(#revGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#101714]/60 border border-emerald-950/70 rounded-2xl p-4">
            <p className="text-xs font-bold text-indigo-300 mb-3 flex items-center gap-1.5">
              <ShoppingBag size={14} />
              <span>عدد الطلبيات</span>
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090D0B',
                      borderColor: '#6366f1',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
