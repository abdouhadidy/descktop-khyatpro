'use client'

import { useState } from 'react'
import { Plus, Search, Bell, PackageSearch, X, Gem, AlertTriangle, Clock } from 'lucide-react'
import OrderCard from '@/components/orders/OrderCard'
import NewOrderModal from '@/components/orders/NewOrderModal'
import { useRouter } from 'next/navigation'
import { MagicCard } from '@/components/ui/magic-card'
import { usePro } from '@/components/providers/ProProvider'
import { WORKFLOW_STAGES, getDeadlineStatus } from '@/lib/tailoring'

interface Shop {
  name: string
  phone: string | null
  address: string | null
  theme_color: string
  logo_url?: string | null
}

interface OrdersStats {
  inService: number
  ready: number
  delivered: number
  total: number
}

interface OrdersClientProps {
  orders: any[]
  shopId: string
  shop: Shop
  stats: OrdersStats
}

export default function OrdersClient({
  orders,
  shopId,
  shop,
  stats,
}: OrdersClientProps) {
  const router = useRouter()
  const { isPro, openUpgradeModal } = usePro()

  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState<boolean>(false)
  const [showQuickSearch, setShowQuickSearch] = useState(false)
  const [quickSearchNum, setQuickSearchNum] = useState('')
  const [foundForgottenOrder, setFoundForgottenOrder] = useState<any>(null)

  const total = stats.total
  const inServiceCount = stats.inService
  const readyCount = stats.ready
  const deliveredCount = stats.delivered

  const overdueOrders = (orders || []).filter(
    (o) => getDeadlineStatus(o.delivery_date, o.workflow_stage, o.status).state === 'overdue'
  )
  const dueSoonOrders = (orders || []).filter(
    (o) => getDeadlineStatus(o.delivery_date, o.workflow_stage, o.status).state === 'due_soon'
  )

  const handleToggleQuickSearch = () => {
    if (!isPro) {
      openUpgradeModal('البحث السريع برقم الوصل')
      return
    }
    setShowQuickSearch(!showQuickSearch)
  }

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickSearchNum.trim()) {
      setFoundForgottenOrder(null)
      return
    }

    const matched = (orders || []).find(
      (o) => String(o.order_number) === quickSearchNum.trim()
    )

    if (matched) {
      setFoundForgottenOrder(matched)
    } else {
      alert('⚠️ لم يتم العثور على أي وصل بهذا الرقم!')
      setFoundForgottenOrder(null)
    }
  }

  const sendForgottenItemsReminder = (order: any) => {
    if (!isPro) {
      openUpgradeModal('تذكير بالطلبية عبر واتساب')
      return
    }

    let cleanPhone = order.customer_phone?.replace(/\s+/g, '') || ''
    if (!cleanPhone) {
      alert('رقم هاتف الزبون غير متوفر في هذه الطلبية!')
      return
    }
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '212' + cleanPhone.substring(1)
    }

    const creditText =
      order.remaining_amount > 0
        ? `\n💰 الباقي المستحق: ${Number(order.remaining_amount).toFixed(2)} د.م`
        : ''
    const message = `السلام عليكم ${order.customer_name} 🌸،\n\nنود تذكيركم بأن طلبيتكم (رقم #${String(
      order.order_number
    ).padStart(3, '0')}) متواجدة لدى محل خياطة "${shop.name}" وجاهزة للاستلام.${creditText}\n\nمرحباً بكم في أي وقت! 🙏✨`
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank')
  }

  const baseFiltered = (orders || []).filter((o) => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      (o.customer_name || '').toLowerCase().includes(q) ||
      (o.customer_phone && o.customer_phone.includes(q)) ||
      String(o.order_number || '').includes(q)
    )
  })

  const filteredOrders = baseFiltered
    .filter((o) => {
      if (filter === 'all') return true
      if (filter === 'urgent') {
        const st = getDeadlineStatus(o.delivery_date, o.workflow_stage, o.status).state
        return st === 'overdue' || st === 'due_soon'
      }
      const effectiveStage =
        o.workflow_stage ||
        (o.status === 'delivered'
          ? 'delivered'
          : o.status === 'ready'
          ? 'ready'
          : o.status === 'processing'
          ? 'sewing'
          : 'new')
      return effectiveStage === filter
    })
    .map((o) => ({ ...o, ui_key: o.id }))

  return (
    <div className="space-y-4 sm:space-y-5 w-full min-w-0 text-slate-100" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0 bg-gradient-to-br from-[#090D0B] via-[#101714] to-[#0c241b] border border-amber-500/20 rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="min-w-0">
          <h2 className="text-base sm:text-xl font-bold text-white">إدارة الطلبيات ومراحل الخياطة</h2>
          <p className="text-xs text-slate-400 mt-0.5">{total} طلبية إجمالاً</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
          <button
            type="button"
            onClick={handleToggleQuickSearch}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl transition-all border cursor-pointer ${
              showQuickSearch
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                : 'bg-[#101714]/90 text-slate-200 border-emerald-900/60 hover:border-amber-400/40'
            }`}
          >
            {showQuickSearch ? (
              <X size={15} />
            ) : (
              <PackageSearch size={15} className="text-amber-400 shrink-0" />
            )}
            <span className="truncate">
              {showQuickSearch ? 'إغلاق' : 'البحث بالوصل'}
            </span>
            {!isPro && (
              <Gem size={12} className="text-amber-400 fill-amber-400/25 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 text-xs font-black px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer"
          >
            <Plus size={15} className="shrink-0" />
            <span className="truncate">طلبية جديدة</span>
          </button>
        </div>
      </div>

      {(overdueOrders.length > 0 || dueSoonOrders.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-gradient-to-r from-rose-500/15 via-amber-500/10 to-transparent border border-amber-500/35 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {overdueOrders.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-rose-300 font-bold">
                <AlertTriangle size={15} className="text-rose-400" />
                {overdueOrders.length} طلبيات متأخرة عن موعد التسليم!
              </span>
            )}
            {dueSoonOrders.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
                <Clock size={15} className="text-amber-400" />
                {dueSoonOrders.length} طلبيات قريبة التسليم (خلال يومين)
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFilter('urgent')}
            className="px-3 py-1 rounded-xl bg-amber-500 text-slate-950 font-black cursor-pointer"
          >
            عرض المستعجلة
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 min-w-0">
        <MagicCard
          className="p-3.5 border border-amber-500/20 bg-[#090D0B]/90 shadow-md flex items-center gap-3 w-full min-w-0 rounded-2xl"
          gradientColor="rgba(245, 158, 11, 0.15)"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center font-bold text-base shrink-0">
            ✂️
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-400 truncate">في الورشة</p>
            <p className="text-base font-bold text-white truncate">
              {inServiceCount}{' '}
              <span className="text-[11px] text-slate-400 font-normal">طلبيات</span>
            </p>
          </div>
        </MagicCard>

        <MagicCard
          className="p-3.5 border border-emerald-500/20 bg-[#090D0B]/90 shadow-md flex items-center gap-3 w-full min-w-0 rounded-2xl"
          gradientColor="rgba(16, 185, 129, 0.15)"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center justify-center font-bold text-base shrink-0">
            ✨
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-400 truncate">
              جاهز للتسليم
            </p>
            <p className="text-base font-bold text-white truncate">
              {readyCount}{' '}
              <span className="text-[11px] text-slate-400 font-normal">طلبيات</span>
            </p>
          </div>
        </MagicCard>

        <MagicCard
          className="p-3.5 border border-emerald-950/70 bg-[#090D0B]/90 shadow-md flex items-center gap-3 w-full min-w-0 rounded-2xl"
          gradientColor="rgba(148, 163, 184, 0.12)"
        >
          <div className="w-10 h-10 rounded-xl bg-slate-800 border border-emerald-900/60 text-slate-300 flex items-center justify-center font-bold text-base shrink-0">
            ✅
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-slate-400 truncate">
              تم التسليم
            </p>
            <p className="text-base font-bold text-white truncate">
              {deliveredCount}{' '}
              <span className="text-[11px] text-slate-400 font-normal">طلبيات</span>
            </p>
          </div>
        </MagicCard>
      </div>

      {showQuickSearch && isPro && (
        <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 p-4 sm:p-5 rounded-2xl border border-amber-400/30 shadow-lg min-w-0">
          <h3 className="font-bold text-amber-300 flex items-center gap-2 text-xs sm:text-base">
            🔍 البحث السريع برقم الوصل
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-300 mt-1">
            أدخل رقم الوصل للعثور على الطلبية وإرسال تذكير للزبون عبر واتساب.
          </p>

          <form
            onSubmit={handleQuickSearch}
            className="flex flex-col sm:flex-row gap-2 mt-3 max-w-md"
          >
            <input
              type="text"
              value={quickSearchNum}
              onChange={(e) => setQuickSearchNum(e.target.value)}
              placeholder="مثال: 105"
              className="flex-1 border border-emerald-900/60 rounded-xl px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-amber-400 text-center font-bold bg-[#101714] text-white"
            />
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors shrink-0 cursor-pointer"
            >
              بحث
            </button>
          </form>

          {foundForgottenOrder && (
            <div className="mt-4 p-3.5 bg-[#090D0B] rounded-xl border border-amber-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
              <div className="min-w-0">
                <span className="inline-block bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-bold mb-1">
                  طلب رقم #{String(foundForgottenOrder.order_number).padStart(3, '0')}
                </span>
                <div className="font-bold text-white text-xs sm:text-sm break-words">
                  الزبون: {foundForgottenOrder.customer_name} 👤
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 break-words">
                  الهاتف: {foundForgottenOrder.customer_phone || 'لا يوجد هاتف'} | التاريخ:{' '}
                  {new Date(foundForgottenOrder.created_at).toLocaleDateString('ar-MA')}
                </div>
                <div className="text-[11px] font-bold text-rose-400 mt-0.5">
                  💰 الباقي المستحق: {foundForgottenOrder.remaining_amount || 0} د.م
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => sendForgottenItemsReminder(foundForgottenOrder)}
                  className="w-full sm:w-auto flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all cursor-pointer"
                >
                  <Bell size={14} />
                  <span>تذكير عبر واتساب 🔔</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="relative w-full min-w-0">
        <Search
          size={15}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الزبون، رقم الهاتف، أو رقم الوصل..."
          className="w-full bg-[#090D0B]/90 border border-amber-500/20 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 min-w-0">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`text-[11px] sm:text-xs font-bold px-3.5 py-1.5 rounded-full border whitespace-nowrap transition-all cursor-pointer ${
            filter === 'all'
              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
              : 'bg-[#090D0B]/80 text-slate-300 border-emerald-950/70 hover:border-amber-500/35'
          }`}
        >
          الكل ({total})
        </button>

        {(overdueOrders.length > 0 || dueSoonOrders.length > 0) && (
          <button
            type="button"
            onClick={() => setFilter('urgent')}
            className={`text-[11px] sm:text-xs font-bold px-3.5 py-1.5 rounded-full border whitespace-nowrap transition-all cursor-pointer ${
              filter === 'urgent'
                ? 'bg-rose-500 text-white border-rose-400 shadow-sm'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:border-rose-400'
            }`}
          >
            ⏰ مستعجلة / متأخرة ({overdueOrders.length + dueSoonOrders.length})
          </button>
        )}

        {WORKFLOW_STAGES.map((st) => (
          <button
            key={st.key}
            type="button"
            onClick={() => setFilter(st.key)}
            className={`text-[11px] sm:text-xs font-bold px-3.5 py-1.5 rounded-full border whitespace-nowrap transition-all cursor-pointer ${
              filter === st.key
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                : 'bg-[#090D0B]/80 text-slate-300 border-emerald-950/70 hover:border-amber-500/35'
            }`}
          >
            {st.emoji} {st.label}
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="text-center py-12 bg-[#090D0B]/80 rounded-2xl border border-emerald-950/70">
          <p className="text-slate-400 text-xs sm:text-sm">لا توجد طلبيات مطابقة</p>
        </div>
      ) : (
        <div className="grid gap-3 grid-cols-1 lg:grid-cols-2 min-w-0">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.ui_key}
              order={order}
              shop={shop}
              onUpdate={() => router.refresh()}
            />
          ))}
        </div>
      )}

      {showModal && (
        <NewOrderModal
          shopId={shopId}
          onClose={() => {
            setShowModal(false)
            setTimeout(() => {
              router.refresh()
            }, 100)
          }}
        />
      )}
    </div>
  )
}