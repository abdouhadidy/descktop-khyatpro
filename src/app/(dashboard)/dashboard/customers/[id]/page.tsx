'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowRight,
  User,
  Phone,
  CreditCard,
  ShoppingBag,
  CheckCircle2,
  Clock,
  TrendingUp,
  Loader2,
  FileText,
  X,
  Gem,
  Lock,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { usePro, ProBadge } from '@/components/providers/ProProvider'

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: {
    label: 'في الخياطة ✂️',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  processing: {
    label: 'في الخياطة ✂️',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  ready: {
    label: 'جاهز للبروفة/التسليم ✨',
    color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  delivered: {
    label: 'تم التسليم ✅',
    color: 'bg-slate-800 text-slate-400 border-emerald-900/60',
  },
}

interface OrderItem {
  id: string
  service_name: string
  quantity: number
  price: number
  is_delivered?: boolean
  delivered_at?: string | null
  delivered_to?: string | null
}

interface Order {
  id: string
  order_number?: string | number | null
  created_at: string
  total_amount: number
  amount_paid: number
  remaining_amount: number
  status: string
  customer_name?: string
  customer_phone?: string | null
  delivered_to?: string | null
  order_items: OrderItem[]
}

const formatDateTimeClean = (dateString: string) => {
  const d = new Date(dateString)
  if (isNaN(d.getTime())) return '---'
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${year}/${month}/${day} ${hours}:${minutes}`
}

export default function CustomerProfilePage() {
  const { id } = useParams()
  const router = useRouter()
  const supabase = createClient()
  const { isPro, openUpgradeModal } = usePro()

  const [loading, setLoading] = useState(true)
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '' })
  const [orders, setOrders] = useState<Order[]>([])
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  useEffect(() => {
    const fetchCustomerData = async () => {
      if (!id) return
      setLoading(true)

      try {
        const rawParam = decodeURIComponent(String(id).trim())

        // 1) دعم الزبون العابر المنفرد عبر order-<id>
        if (rawParam.startsWith('order-')) {
          const orderId = rawParam.replace('order-', '')
          const { data: singleOrder } = await supabase
            .from('orders')
            .select(
              `*, order_items (id, service_name, quantity, price, is_delivered, delivered_at, delivered_to)`
            )
            .eq('id', orderId)
            .maybeSingle()

          if (singleOrder) {
            setCustomerInfo({
              name: singleOrder.customer_name || 'زبون عابر',
              phone: singleOrder.customer_phone || 'بدون هاتف',
            })
            setOrders([singleOrder])
          }
          setLoading(false)
          return
        }

        // 2) البحث برقم الهاتف أو الاسم
        const { data: latestOrder } = await supabase
          .from('orders')
          .select('customer_name, customer_phone')
          .eq('customer_phone', rawParam)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        let targetName = latestOrder?.customer_name || ''
        if (!targetName && isNaN(Number(rawParam))) {
          targetName = rawParam
        }

        if (latestOrder?.customer_phone) {
          const { data: allByPhone } = await supabase
            .from('orders')
            .select(
              `*, order_items (id, service_name, quantity, price, is_delivered, delivered_at, delivered_to)`
            )
            .eq('customer_phone', rawParam)
            .order('created_at', { ascending: false })

          if (allByPhone) {
            setCustomerInfo({
              name: targetName || 'زبون',
              phone: rawParam,
            })
            setOrders(allByPhone)
            setLoading(false)
            return
          }
        }

        if (targetName) {
          const { data: allByName } = await supabase
            .from('orders')
            .select(
              `*, order_items (id, service_name, quantity, price, is_delivered, delivered_at, delivered_to)`
            )
            .eq('customer_name', targetName)
            .order('created_at', { ascending: false })

          if (allByName) {
            setCustomerInfo({
              name: targetName,
              phone: allByName[0]?.customer_phone || 'بدون هاتف',
            })
            setOrders(allByName)
          }
        }
      } catch (err) {
        console.error('Error loading customer profile:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchCustomerData()
  }, [id, supabase])

  const totalOrdersCount = orders.length
  const totalPaid = orders.reduce((sum, o) => sum + (Number(o.amount_paid) || 0), 0)
  const totalCredit = orders.reduce(
    (sum, o) => sum + (Number(o.remaining_amount) || 0),
    0
  )

  const pendingItems: { name: string; qty: number; status: string }[] = []
  const deliveredItems: {
    name: string
    qty: number
    date: string
    recipient: string
  }[] = []

  orders.forEach((order) => {
    if (order.order_items && Array.isArray(order.order_items)) {
      order.order_items.forEach((item) => {
        const itemName = item.service_name || 'قطعة غير معرفة'
        const itemQty = item.quantity || 1
        const isItemDelivered = item.is_delivered || order.status === 'delivered'

        if (isItemDelivered) {
          deliveredItems.push({
            name: itemName,
            qty: itemQty,
            date: formatDateTimeClean(item.delivered_at || order.created_at),
            recipient: item.delivered_to || order.delivered_to || 'الزبون نفسه',
          })
        } else {
          pendingItems.push({
            name: itemName,
            qty: itemQty,
            status: order.status,
          })
        }
      })
    }
  })

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
        <Loader2 size={28} className="animate-spin text-amber-400" />
        <p className="text-xs">جاري تحميل كشف الحساب...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5 text-slate-100 max-w-5xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#090D0B] via-[#101714] to-[#082F49] border border-amber-500/25 rounded-2xl p-5 shadow-lg shadow-cyan-950/20">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-cyan-200 mb-4"
        >
          <ArrowRight size={15} />
          <span>رجوع لقائمة الزبناء</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0">
              <User size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-white">
                  {customerInfo.name || 'كشف حساب الزبون'}
                </h1>
                <ProBadge />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1 dir-ltr w-fit">
                <Phone size={12} className="text-amber-400" />
                <span>{customerInfo.phone}</span>
              </div>
            </div>
          </div>

          <div className="text-xs bg-[#101714]/80 border border-emerald-950/70 px-3.5 py-2 rounded-xl">
            <span className="text-slate-400">عدد الطلبيات: </span>
            <span className="font-bold text-amber-300">{totalOrdersCount}</span>
          </div>
        </div>
      </div>

      {/* 🔒 قفل الباقة المجانية */}
      {!isPro ? (
        <div className="rounded-3xl bg-[#090D0B]/90 border border-amber-400/30 p-6 sm:p-10 text-center shadow-2xl shadow-amber-950/20 max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/20 to-yellow-500/10 border border-amber-400/40 flex items-center justify-center mx-auto mb-4">
            <Gem size={32} className="text-amber-400" />
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white flex items-center justify-center gap-2">
            <Lock size={18} className="text-amber-400" />
            <span>كشف الحساب وتتبع الكريدي خاص بباقة Pro</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
            في باقة Pro كتشوف سجل الديون المتبقية، جميع القطع اللي باقية فالمحل أو تسلمات، وتفاصيل فواتير كل زبون وزبون عابر بالتاريخ والساعة.
          </p>
          <button
            type="button"
            onClick={() => openUpgradeModal('كشف الحساب وتتبع الكريدي الكامل')}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 shadow-lg transition-all"
          >
            <Gem size={16} />
            <span>افتح كشف الحساب — باقة Pro</span>
          </button>
        </div>
      ) : (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#090D0B]/90 border border-amber-500/20 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center shrink-0">
                <ShoppingBag size={18} />
              </div>
              <div>
                <p className="text-xs text-slate-400">إجمالي الطلبيات</p>
                <p className="text-lg font-black text-white">{totalOrdersCount}</p>
              </div>
            </div>

            <div className="bg-[#090D0B]/90 border border-emerald-500/20 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center justify-center shrink-0">
                <TrendingUp size={18} />
              </div>
              <div>
                <p className="text-xs text-slate-400">المبلغ المؤدى</p>
                <p className="text-lg font-black text-emerald-300 font-mono">
                  {totalPaid.toFixed(2)} د.م
                </p>
              </div>
            </div>

            <div className="bg-[#090D0B]/90 border border-rose-500/20 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center shrink-0">
                <CreditCard size={18} />
              </div>
              <div>
                <p className="text-xs text-slate-400">الباقي (الكريدي)</p>
                <p className="text-lg font-black text-rose-400 font-mono">
                  {totalCredit.toFixed(2)} د.م
                </p>
              </div>
            </div>
          </div>

          {/* Pending vs Delivered Items */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[#090D0B]/90 border border-amber-500/20 rounded-2xl p-4 sm:p-5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3 pb-2 border-b border-emerald-950/70">
                <Clock size={16} className="text-amber-400" />
                <span>القطع التي ما زالت في المحل ({pendingItems.length})</span>
              </h3>
              {pendingItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  لا توجد قطع معلقة حالياً
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {pendingItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-[#101714]/70 border border-emerald-950/70 px-3 py-2 rounded-xl text-xs"
                    >
                      <span className="font-semibold text-slate-200">
                        {item.name} × {item.qty}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] ${
                          (statusConfig[item.status] || statusConfig.pending).color
                        }`}
                      >
                        {(statusConfig[item.status] || statusConfig.pending).label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#090D0B]/90 border border-amber-500/20 rounded-2xl p-4 sm:p-5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3 pb-2 border-b border-emerald-950/70">
                <CheckCircle2 size={16} className="text-emerald-400" />
                <span>القطع المسلمة ({deliveredItems.length})</span>
              </h3>
              {deliveredItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  لم يتم تسليم أي قطعة بعد
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {deliveredItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-[#101714]/70 border border-emerald-950/70 px-3 py-2 rounded-xl text-xs gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-200 truncate">
                          {item.name} × {item.qty}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          المستلم: {item.recipient}
                        </p>
                      </div>
                      <span className="text-[10px] text-amber-300 font-mono shrink-0">
                        {item.date}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Orders History Table */}
          <div className="bg-[#090D0B]/90 border border-amber-500/20 rounded-2xl overflow-hidden shadow-lg">
            <div className="px-4 sm:px-5 py-4 border-b border-emerald-950/70">
              <h3 className="text-sm font-bold text-white">سجل الفواتير والمعاملات</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead className="bg-[#101714]/80 text-slate-400 text-xs border-b border-emerald-950/70">
                  <tr>
                    <th className="px-4 py-3">رقم الفاتورة</th>
                    <th className="px-4 py-3">التاريخ والساعة</th>
                    <th className="px-4 py-3">المجموع</th>
                    <th className="px-4 py-3">الباقي</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3 text-center">معاينة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {orders.map((order) => {
                    const st = statusConfig[order.status] || statusConfig.pending
                    const ordNum = order.order_number
                      ? `#${String(order.order_number).padStart(3, '0')}`
                      : `#${order.id.slice(-5).toUpperCase()}`
                    return (
                      <tr key={order.id} className="hover:bg-[#101714]/40">
                        <td className="px-4 py-3 font-mono font-bold text-amber-300">
                          {ordNum}
                        </td>
                        <td className="px-4 py-3 text-slate-300 font-mono text-xs">
                          {formatDateTimeClean(order.created_at)}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-white">
                          {Number(order.total_amount).toFixed(2)} د.م
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-rose-400">
                          {Number(order.remaining_amount).toFixed(2)} د.م
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border ${st.color}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-cyan-200 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-lg"
                          >
                            <FileText size={13} />
                            <span>التفاصيل</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Invoice Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          dir="rtl"
        >
          <div className="bg-[#090D0B] border border-amber-500/30 rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-emerald-950/70 pb-3">
              <h4 className="font-bold text-white text-sm">
                تفاصيل الفاتورة{' '}
                <span className="text-amber-300 font-mono">
                  #
                  {selectedOrder.order_number
                    ? String(selectedOrder.order_number).padStart(3, '0')
                    : selectedOrder.id.slice(-5).toUpperCase()}
                </span>
              </h4>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {(selectedOrder.order_items || []).map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center text-xs bg-[#101714]/70 px-3 py-2 rounded-xl border border-emerald-950/70"
                >
                  <span className="text-slate-200">
                    {item.service_name} × {item.quantity}
                  </span>
                  <span className="font-mono font-bold text-amber-300">
                    {(item.price * item.quantity).toFixed(2)} د.م
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-emerald-950/70 pt-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">المجموع:</span>
                <span className="font-mono font-bold text-white">
                  {Number(selectedOrder.total_amount).toFixed(2)} د.م
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">المؤدى:</span>
                <span className="font-mono text-emerald-300">
                  {Number(selectedOrder.amount_paid).toFixed(2)} د.م
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">الباقي:</span>
                <span className="font-mono font-bold text-rose-400">
                  {Number(selectedOrder.remaining_amount).toFixed(2)} د.م
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
