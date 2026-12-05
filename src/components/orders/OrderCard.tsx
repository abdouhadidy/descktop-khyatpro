'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Trash2, MessageCircle, Gem, Scissors, Ruler, Calendar } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import InvoiceButton from '@/components/invoice/InvoiceButton'
import PartialDeliveryModal from '@/components/orders/PartialDeliveryModal'
import { usePro } from '@/components/providers/ProProvider'

interface OrderItem {
  id: string
  service_name: string
  quantity: number
  price: number
  workshop_stage?: string
  artisan_name?: string | null
  is_delivered?: boolean
}

interface Order {
  id: string
  order_number?: number
  customer_name: string
  customer_phone: string | null
  total_amount: number
  amount_paid: number
  remaining_amount: number
  status: string
  created_at: string
  fitting_date?: string | null
  delivery_date?: string | null
  measurements?: Record<string, string> | null
  notes?: string | null
  order_items: OrderItem[]
  delivered_to?: string
  is_ui_split?: boolean
}

interface Shop {
  name: string
  phone: string | null
  address: string | null
  theme_color: string
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: {
    label: 'في الخياطة ✂️',
    color: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  },
  processing: {
    label: 'في الخياطة ✂️',
    color: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  },
  ready: {
    label: 'جاهز للبروفة/التسليم ✨',
    color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  delivered: {
    label: 'تم التسليم ✅',
    color: 'bg-slate-800/70 text-slate-400 border-emerald-900/60',
  },
}


const WORKSHOP_STAGES = [
  { key: 'received', label: 'استلام 📥' },
  { key: 'cutting', label: 'فصالة ✂️' },
  { key: 'embroidery', label: 'طرز / زواق 🧵' },
  { key: 'sfifa', label: 'سفيفة وعقاد 🪡' },
  { key: 'fitting', label: 'جاهز للبروفة 👗' },
  { key: 'finishing', label: 'تشطيب ومصلوح ✨' },
  { key: 'ready', label: 'جاهز للتسليم ✅' },
]

const MEASUREMENT_LABELS: Record<string, string> = {
  quarter_chest: 'ربع الصدر',
  quarter_waist: 'ربع الحزام',
  quarter_hips: 'ربع الورك',
  length: 'الطول',
  shoulders: 'الكتاف',
  sleeves: 'الكمام',
  armhole: 'التركيز',
  neck_hood: 'القب/الكول',
  slit_hem: 'الفتحات',
  fabric_note: 'الثوب/الزواقة',
}

export default function OrderCard({
  order,
  shop,
  onUpdate,
}: {
  order: Order
  shop: Shop
  onUpdate: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const supabase = createClient()
  const router = useRouter()
  const { isPro, openUpgradeModal } = usePro()

  const status = statusConfig[order.status] || statusConfig['pending']

  const formatWhatsappPhone = (rawPhone: string | null) => {
    if (!rawPhone) return ''
    let clean = rawPhone.replace(/[\s\-()]/g, '')
    if (clean.startsWith('0')) {
      clean = '212' + clean.substring(1)
    } else if (clean.startsWith('+')) {
      clean = clean.substring(1)
    }
    return clean
  }

  const handleSendWhatsAppReady = () => {
    if (!isPro) {
      openUpgradeModal('إشعارات الجاهزية عبر واتساب')
      return
    }

    const cleanPhone = formatWhatsappPhone(order.customer_phone)
    if (!cleanPhone) {
      alert('رقم هاتف الزبون غير متوفر في هذه الطلبية!')
      return
    }

    const orderNum = order.order_number
      ? `#${String(order.order_number).padStart(3, '0')}`
      : `#${order.id.slice(-5).toUpperCase()}`

    const creditLine =
      Number(order.remaining_amount) > 0
        ? `\n💰 الباقي المستحق عند الاستلام: ${Number(order.remaining_amount).toFixed(2)} د.م`
        : '\n✅ الفاتورة مؤداة بالكامل'

    const message = `السلام عليكم ${order.customer_name} 🌸،\n\nنخبركم أن طلبيتكم رقم ${orderNum} لدى محل خياطة "${shop.name}" أصبحت جاهزة للاستلام ✨.${creditLine}\n\nمرحباً بكم في أي وقت!`

    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`,
      '_blank'
    )
  }


  const handleStageChange = async (itemId: string, newStage: string) => {
    const { error } = await supabase
      .from('order_items')
      .update({ workshop_stage: newStage })
      .eq('id', itemId)
    if (!error) {
      onUpdate()
      router.refresh()
    }
  }

  const handleArtisanSave = async (itemId: string, artisanName: string) => {
    const { error } = await supabase
      .from('order_items')
      .update({ artisan_name: artisanName.trim() || null })
      .eq('id', itemId)
    if (!error) {
      onUpdate()
    }
  }

  const handleSendWhatsAppFitting = () => {
    if (!isPro) {
      openUpgradeModal('دعوة الزبون للبروفة عبر واتساب')
      return
    }
    const cleanPhone = formatWhatsappPhone(order.customer_phone)
    if (!cleanPhone) {
      alert('رقم هاتف الزبون غير متوفر في هذه الطلبية!')
      return
    }
    const orderNum = order.order_number
      ? `#${String(order.order_number).padStart(3, '0')}`
      : `#${order.id.slice(-5).toUpperCase()}`
    const fittingLine = order.fitting_date
      ? `
📅 موعد البروفة: ${order.fitting_date}`
      : ''
    const message = `السلام عليكم ${order.customer_name} 🌸،

نخبركم أن طلبيتكم رقم ${orderNum} لدى "${shop.name}" جاهزة الآن للبروفة (القياس الأولي) 👗.${fittingLine}

مرحباً بكم في المحل!`
    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`,
      '_blank'
    )
  }

  const handleDeleteOrder = async () => {
    const confirmDelete = window.confirm(
      `⚠️ هل أنت متأكد من حذف فاتورة الزبون "${order.customer_name}" نهائياً؟ هاد العملية لا يمكنك التراجع عليها!`
    )

    if (!confirmDelete) return

    setLoading(true)
    const { error } = await supabase.from('orders').delete().eq('id', order.id)
    setLoading(false)

    if (error) {
      alert(`❌ حدث خطأ أثناء الحذف: ${error.message}`)
    } else {
      onUpdate()
      router.refresh()
    }
  }

  const handleAdvanceStatus = async () => {
    if (order.status === 'pending' || order.status === 'processing') {
      setLoading(true)
      await supabase.from('orders').update({ status: 'ready' }).eq('id', order.id)
      setLoading(false)
      onUpdate()
      router.refresh()
      return
    }

    // في الباقة المجانية: تسليم الطلبية كاملة مباشرة بدون التسليم الجزئي
    if (!isPro) {
      setLoading(true)
      const itemIds = (order.order_items || []).map((i) => i.id)
      if (itemIds.length > 0) {
        await supabase
          .from('order_items')
          .update({ is_delivered: true, delivered_at: new Date().toISOString() })
          .in('id', itemIds)
      }
      await supabase
        .from('orders')
        .update({
          status: 'delivered',
          delivered_to: `${order.customer_name} (كل القطع)`,
        })
        .eq('id', order.id)
      setLoading(false)
      onUpdate()
      router.refresh()
      return
    }

    setIsModalOpen(true)
  }

  const handleFinalDelivery = async (
    selectedItemIds: string[],
    deliveredToPerson: string
  ) => {
    setIsModalOpen(false)
    setLoading(true)

    await supabase
      .from('order_items')
      .update({ is_delivered: true, delivered_at: new Date().toISOString() })
      .in('id', selectedItemIds)

    const { data: allItems } = await supabase
      .from('order_items')
      .select('is_delivered')
      .eq('order_id', order.id)

    const totalCount = allItems?.length || 0
    const deliveredCount = allItems?.filter((i) => i.is_delivered).length || 0

    const isFullyDelivered = totalCount === deliveredCount
    const finalStatus = isFullyDelivered ? 'delivered' : 'partial'

    await supabase
      .from('orders')
      .update({
        status: finalStatus,
        delivered_to: `${deliveredToPerson} (${isFullyDelivered ? 'كل القطع' : 'بعض القطع'})`,
      })
      .eq('id', order.id)

    setLoading(false)
    onUpdate()
    router.refresh()
  }

  const hasPhone = Boolean(order.customer_phone && order.customer_phone.trim())

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 w-full min-w-0 transition-all backdrop-blur-md ${
        order.status === 'delivered'
          ? 'bg-[#090D0B]/55 border-emerald-950/70/80 opacity-85'
          : 'bg-[#090D0B]/90 border-amber-500/20 shadow-lg shadow-cyan-950/20 hover:border-amber-400/35'
      }`}
    >
      {/* Top Row: Customer Info + Status + Expand Button */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-bold text-xs sm:text-sm shrink-0 border ${
              order.status === 'delivered'
                ? 'bg-slate-800/80 text-slate-400 border-emerald-900/60'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            }`}
          >
            {order.customer_name ? order.customer_name.charAt(0) : '🔑'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p
                className={`font-semibold text-xs sm:text-sm truncate ${
                  order.status === 'delivered' ? 'text-slate-400' : 'text-white'
                }`}
              >
                {order.customer_name}
              </p>
              {order.order_number && (
                <span className="text-[10px] font-mono bg-slate-800 text-amber-300 px-1.5 py-0.5 rounded border border-emerald-900/60 shrink-0">
                  #{String(order.order_number).padStart(3, '0')}
                </span>
              )}
              {order.is_ui_split && (
                <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold shrink-0">
                  جزء من طلب
                </span>
              )}
            </div>
            {order.customer_phone && (
              <div className="flex items-center gap-1 mt-0.5 text-slate-400 text-[11px] sm:text-xs dir-ltr truncate">
                {order.customer_phone}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`text-[10px] sm:text-xs font-medium px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border whitespace-nowrap ${status.color}`}
          >
            {status.label}
          </span>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800/70 rounded-lg transition-colors"
            aria-label="تفاصيل الطلب"
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {/* Expanded Order Items + Workshop Stage & Measurements */}
      {expanded && (
        <div className="border-t border-emerald-950/70 mt-3 pt-3 space-y-3">
          {order.order_items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[#090D0B]/60 border border-emerald-950/70 p-2.5 space-y-2"
            >
              <div className="flex justify-between gap-2 text-xs sm:text-sm items-center">
                <span
                  className={`flex items-center gap-1.5 flex-wrap ${
                    item.is_delivered
                      ? 'line-through text-slate-500'
                      : 'text-slate-200 font-medium'
                  }`}
                >
                  {item.service_name} × {item.quantity}
                  {item.is_delivered && (
                    <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-normal">
                      تخدات 📦
                    </span>
                  )}
                </span>
                <span
                  className={`font-mono shrink-0 ${
                    item.is_delivered ? 'text-slate-500' : 'text-amber-300 font-bold'
                  }`}
                >
                  {item.price} د.م
                </span>
              </div>

              {!item.is_delivered && order.status !== 'delivered' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    <Scissors size={12} className="text-amber-400 shrink-0" />
                    <select
                      value={item.workshop_stage || 'received'}
                      onChange={(e) => handleStageChange(item.id, e.target.value)}
                      className="w-full rounded-lg bg-[#101714] border border-emerald-900/60 px-2 py-1 text-slate-200 focus:border-amber-500 focus:outline-none"
                    >
                      {WORKSHOP_STAGES.map((st) => (
                        <option key={st.key} value={st.key}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    defaultValue={item.artisan_name || ''}
                    placeholder="اسم الصانع / المعلم..."
                    onBlur={(e) => handleArtisanSave(item.id, e.target.value)}
                    className="w-full rounded-lg bg-[#101714] border border-emerald-900/60 px-2 py-1 text-slate-200 placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
          ))}

          {/* القياسات والملاحظات */}
          {order.measurements && Object.values(order.measurements).some(Boolean) && (
            <div className="rounded-xl bg-[#101714]/80 border border-amber-500/20 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                <Ruler size={13} />
                <span>القياسات المحفوظة:</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {Object.entries(order.measurements)
                  .filter(([, v]) => Boolean(v))
                  .map(([k, v]) => (
                    <span
                      key={k}
                      className="px-2 py-0.5 rounded-md bg-[#090D0B] border border-emerald-900/60 text-slate-200"
                    >
                      {MEASUREMENT_LABELS[k] || k}: <strong className="text-amber-300">{v}</strong>
                    </span>
                  ))}
              </div>
            </div>
          )}

          {order.notes && (
            <p className="text-[11px] text-slate-300 bg-[#090D0B]/60 rounded-lg px-2.5 py-1.5 border border-emerald-950/70">
              📝 {order.notes}
            </p>
          )}
        </div>
      )}

      {/* Bottom Footer: Date & Price + Actions */}
      <div className="px-2 py-2 mt-3 bg-[#101714]/70 rounded-xl flex flex-wrap items-center justify-between gap-2 border border-emerald-950/70/80 min-w-0">
        <div className="flex items-center gap-2.5 text-[11px] shrink-0">
          <span className="text-slate-400">
            {new Date(order.created_at).toLocaleDateString('ar-MA')}
          </span>
          <span className="font-mono font-bold text-amber-300">
            {Number(order.total_amount).toFixed(0)} د.م
          </span>
          {order.fitting_date && (
            <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 px-1.5 py-0.5 rounded-md font-semibold">
              <Calendar size={10} />
              بروفة {order.fitting_date}
            </span>
          )}
          {Number(order.remaining_amount) > 0 && (
            <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/25 px-1.5 py-0.5 rounded-md font-semibold">
              باقي {Number(order.remaining_amount).toFixed(0)} د.م
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {order.status !== 'delivered' && (
            <button
              type="button"
              onClick={handleDeleteOrder}
              disabled={loading}
              title="إلغاء وحذف الفاتورة"
              className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-colors border border-transparent hover:border-rose-500/25 disabled:opacity-50 shrink-0"
            >
              <Trash2 size={15} />
            </button>
          )}

          {order.status !== 'delivered' && hasPhone && (
            <button
              type="button"
              onClick={handleSendWhatsAppFitting}
              title="دعوة الزبون للبروفة عبر واتساب"
              className="flex items-center gap-1 text-[11px] sm:text-xs font-bold px-2 py-1.5 rounded-xl border bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25 transition-all whitespace-nowrap shrink-0"
            >
              <MessageCircle size={13} className="shrink-0" />
              <span>بروفة</span>
            </button>
          )}

          {order.status !== 'delivered' && hasPhone && (
            <button
              type="button"
              onClick={handleSendWhatsAppReady}
              title={
                isPro
                  ? 'إرسال إشعار الجاهزية عبر واتساب'
                  : 'ميزة Pro — اضغط للترقية'
              }
              className={`flex items-center gap-1 text-[11px] sm:text-xs font-bold px-2.5 py-1.5 rounded-xl border transition-all whitespace-nowrap shrink-0 ${
                !isPro
                  ? 'bg-slate-800/90 text-amber-300 border-amber-400/35 hover:border-amber-400/60'
                  : order.status === 'ready'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30 shadow-sm shadow-emerald-950/30'
                  : 'bg-slate-800/80 text-emerald-300 border-emerald-900/60 hover:border-emerald-500/40 hover:bg-emerald-500/10'
              }`}
            >
              <MessageCircle size={14} className="shrink-0" />
              <span>واتساب</span>
              {!isPro && (
                <Gem
                  size={12}
                  className="text-amber-400 fill-amber-400/25 shrink-0"
                />
              )}
            </button>
          )}

          <div className="shrink-0">
            <InvoiceButton order={order} shop={shop} />
          </div>

          {order.status !== 'delivered' && (
            <button
              type="button"
              onClick={handleAdvanceStatus}
              disabled={loading}
              className="text-[11px] sm:text-xs font-bold px-2.5 sm:px-3.5 py-1.5 rounded-xl border bg-gradient-to-r from-amber-500 to-emerald-600 text-white border-amber-400/30 hover:from-amber-400 hover:to-emerald-500 transition-all shadow-sm shadow-amber-950/40 whitespace-nowrap"
            >
              {loading
                ? '...'
                : order.status === 'ready'
                ? isPro
                  ? 'تسليم القطع ✅'
                  : 'تسليم الطلبية ✅'
                : 'جاهز للتسليم ✨'}
            </button>
          )}
        </div>
      </div>

      <PartialDeliveryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        orderItems={order.order_items}
        onConfirm={handleFinalDelivery}
      />
    </div>
  )
}