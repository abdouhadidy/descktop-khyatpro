'use client'

import { useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Trash2,
  MessageCircle,
  Gem,
  Scissors,
  Ruler,
  Calendar,
  AlertTriangle,
  Clock,
  CreditCard,
  Image as ImageIcon,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import InvoiceButton from '@/components/invoice/InvoiceButton'
import PartialDeliveryModal from '@/components/orders/PartialDeliveryModal'
import OrderPaymentsModal from '@/components/orders/OrderPaymentsModal'
import { usePro } from '@/components/providers/ProProvider'
import {
  db,
  enqueueSync,
  isBrowserOnline,
} from '@/lib/db'
import {
  WORKFLOW_STAGES,
  ALL_MEASUREMENT_LABELS,
  getGarmentLabel,
  getStageMeta,
  getDeadlineStatus,
  getPaymentStatusLabel,
  formatWhatsAppPhone,
  WorkflowStage,
} from '@/lib/tailoring'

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
  shop_id?: string
  order_number?: number
  customer_name: string
  customer_phone: string | null
  total_amount: number
  amount_paid: number
  remaining_amount: number
  status: string
  workflow_stage?: WorkflowStage | string | null
  garment_type?: string | null
  fabric_source?: string | null
  fabric_meters?: number | null
  fabric_color?: string | null
  model_photos?: string[] | null
  model_notes?: string | null
  fabric_cost?: number
  sewing_cost?: number
  embroidery_cost?: number
  accessories_cost?: number
  profit_margin?: number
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
  logo_url?: string | null
}

const ITEM_STAGES = [
  { key: 'received', label: 'استلام 📥' },
  { key: 'cutting', label: 'فصالة ✂️' },
  { key: 'sewing', label: 'خياطة 🪡' },
  { key: 'embroidery', label: 'طرز / زواق 🧵' },
  { key: 'sfifa', label: 'سفيفة وعقاد 🪡' },
  { key: 'fitting', label: 'تجربة 👗' },
  { key: 'alterations', label: 'تعديلات 🔧' },
  { key: 'ready', label: 'جاهز ✅' },
]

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
  const [isPaymentsOpen, setIsPaymentsOpen] = useState(false)
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null)

  const supabase = createClient()
  const router = useRouter()
  const { isPro, openUpgradeModal } = usePro()

  const currentStage = getStageMeta(
    order.workflow_stage ||
      (order.status === 'delivered'
        ? 'delivered'
        : order.status === 'ready'
        ? 'ready'
        : order.status === 'processing'
        ? 'sewing'
        : 'new')
  )
  const deadline = getDeadlineStatus(order.delivery_date, order.workflow_stage, order.status)
  const paymentBadge = getPaymentStatusLabel(
    Number(order.total_amount || 0),
    Number(order.amount_paid || 0)
  )

  const orderNum = order.order_number
    ? `#${String(order.order_number).padStart(3, '0')}`
    : `#${order.id.slice(-5).toUpperCase()}`

  const sendWhatsApp = (message: string, featureLabel: string) => {
    if (!isPro) {
      openUpgradeModal(featureLabel)
      return
    }
    const cleanPhone = formatWhatsAppPhone(order.customer_phone)
    if (!cleanPhone) {
      alert('رقم هاتف الزبون غير متوفر في هذه الطلبية!')
      return
    }
    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`,
      '_blank'
    )
  }

  const handleSendWhatsAppConfirm = () => {
    const deadlineLine = order.delivery_date ? `\n📅 تاريخ التسليم المتوقع: ${order.delivery_date}` : ''
    const paidLine = `\n💵 العربون المدفوع: ${Number(order.amount_paid).toFixed(2)} د.م | الباقي: ${Number(order.remaining_amount).toFixed(2)} د.م`
    sendWhatsApp(
      `السلام عليكم ${order.customer_name} 🌸،\n\nتم تسجيل طلبيتكم رقم ${orderNum} (${getGarmentLabel(order.garment_type)}) بنجاح لدى "${shop.name}".${deadlineLine}${paidLine}\n\nشكراً على ثقتكم! ✂️✨`,
      'رسالة تأكيد الطلبية عبر واتساب'
    )
  }

  const handleSendWhatsAppFitting = () => {
    const fittingLine = order.fitting_date ? `\n📅 موعد التجربة: ${order.fitting_date}` : ''
    sendWhatsApp(
      `السلام عليكم ${order.customer_name} 🌸،\n\nنخبركم أن طلبيتكم رقم ${orderNum} لدى "${shop.name}" جاهزة الآن للتجربة (Essayage) 👗.${fittingLine}\n\nمرحباً بكم في المحل!`,
      'دعوة الزبون للتجربة عبر واتساب'
    )
  }

  const handleSendWhatsAppReady = () => {
    const creditLine =
      Number(order.remaining_amount) > 0
        ? `\n💰 الباقي المستحق عند الاستلام: ${Number(order.remaining_amount).toFixed(2)} د.م`
        : '\n✅ الفاتورة مؤداة بالكامل'
    sendWhatsApp(
      `السلام عليكم ${order.customer_name} 🌸،\n\nنخبركم أن طلبيتكم رقم ${orderNum} لدى "${shop.name}" أصبحت جاهزة للاستلام ✨.${creditLine}\n\nمرحباً بكم في أي وقت!`,
      'إشعار الجاهزية عبر واتساب'
    )
  }

  const handleSendWhatsAppDebtReminder = () => {
    sendWhatsApp(
      `السلام عليكم ${order.customer_name} 🌸،\n\nتذكير لطيف بخصوص الباقي المستحق عن طلبيتكم رقم ${orderNum} لدى "${shop.name}": ${Number(order.remaining_amount).toFixed(2)} د.م.\n\nشكراً لكم وجزاكم الله خيراً! 🙏`,
      'تذكير بالباقي عبر واتساب'
    )
  }

  const handleOrderWorkflowStageChange = async (newStage: WorkflowStage) => {
    const meta = getStageMeta(newStage)
    setLoading(true)
    try {
      await db.orders.update(order.id, {
        workflow_stage: newStage,
        status: meta.legacyStatus,
        updated_at: new Date().toISOString(),
        _dirty: 1,
      })

      if (!isBrowserOnline()) {
        await enqueueSync('orders', 'update', order.id, {
          id: order.id,
          workflow_stage: newStage,
          status: meta.legacyStatus,
        })
        onUpdate()
        return
      }

      const { error } = await supabase
        .from('orders')
        .update({
          workflow_stage: newStage,
          status: meta.legacyStatus,
        })
        .eq('id', order.id)

      if (!error) {
        onUpdate()
        router.refresh()
      } else {
        await enqueueSync('orders', 'update', order.id, {
          id: order.id,
          workflow_stage: newStage,
          status: meta.legacyStatus,
        })
        onUpdate()
      }
    } finally {
      setLoading(false)
    }
  }

  const handleItemStageChange = async (itemId: string, newStage: string) => {
    if (!isBrowserOnline()) return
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
    if (!isBrowserOnline()) return
    const { error } = await supabase
      .from('order_items')
      .update({ artisan_name: artisanName.trim() || null })
      .eq('id', itemId)
    if (!error) {
      onUpdate()
    }
  }

  const handleDeleteOrder = async () => {
    const confirmDelete = window.confirm(
      `⚠️ هل أنت متأكد من حذف طلبية الزبون "${order.customer_name}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء!`
    )
    if (!confirmDelete) return

    setLoading(true)
    try {
      await db.orders.delete(order.id)
      if (!isBrowserOnline()) {
        await enqueueSync('orders', 'delete', order.id, { id: order.id })
        onUpdate()
        return
      }

      const { error } = await supabase.from('orders').delete().eq('id', order.id)
      if (error) {
        await enqueueSync('orders', 'delete', order.id, { id: order.id })
        onUpdate()
      } else {
        onUpdate()
        router.refresh()
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAdvanceStatus = async () => {
    if (order.status === 'pending' || order.status === 'processing') {
      await handleOrderWorkflowStageChange('ready')
      return
    }

    if (!isPro) {
      setLoading(true)
      const nowIso = new Date().toISOString()
      await db.orders.update(order.id, {
        status: 'delivered',
        workflow_stage: 'delivered',
        updated_at: nowIso,
        _dirty: 1,
      })

      if (!isBrowserOnline()) {
        await enqueueSync('orders', 'update', order.id, {
          id: order.id,
          status: 'delivered',
          workflow_stage: 'delivered',
          delivered_to: order.customer_name,
        })
        setLoading(false)
        onUpdate()
        return
      }

      const itemIds = (order.order_items || []).map((i) => i.id)
      if (itemIds.length > 0) {
        await supabase
          .from('order_items')
          .update({ is_delivered: true, delivered_at: nowIso })
          .in('id', itemIds)
      }
      await supabase
        .from('orders')
        .update({
          status: 'delivered',
          workflow_stage: 'delivered',
          delivered_to: order.customer_name,
        })
        .eq('id', order.id)
      setLoading(false)
      onUpdate()
      router.refresh()
      return
    }

    setIsModalOpen(true)
  }

  const dateObj = new Date(order.created_at)
  const formattedDate = dateObj.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

  const modelPhotos = Array.isArray(order.model_photos) ? order.model_photos : []

  return (
    <div
      className={`bg-[#101714] border rounded-2xl p-4 sm:p-5 transition-all space-y-3 ${
        deadline.state === 'overdue'
          ? 'border-rose-500/50 shadow-lg shadow-rose-950/20'
          : deadline.state === 'due_soon'
          ? 'border-amber-500/50 shadow-lg shadow-amber-950/20'
          : 'border-emerald-950/70 hover:border-emerald-800/70'
      }`}
      dir="rtl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-900 border border-emerald-900/60 text-amber-400">
              {orderNum}
            </span>
            <h3 className="font-black text-white text-base truncate">
              {order.customer_name}
            </h3>
            {order.garment_type && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-950/80 text-emerald-300 border border-emerald-800/50">
                {getGarmentLabel(order.garment_type)}
              </span>
            )}
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${currentStage.color}`}
            >
              {currentStage.emoji} {currentStage.label}
            </span>
            {deadline.state === 'overdue' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                <AlertTriangle size={12} />
                {deadline.label}
              </span>
            )}
            {deadline.state === 'due_soon' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <Clock size={12} />
                {deadline.label}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span>📅 {formattedDate}</span>
            {order.customer_phone && (
              <span dir="ltr" className="font-mono text-slate-300">
                📞 {order.customer_phone}
              </span>
            )}
            {order.fitting_date && (
              <span className="text-pink-300 font-medium">
                👗 تجربة: {order.fitting_date}
              </span>
            )}
            {order.delivery_date && (
              <span className="text-amber-300 font-medium">
                ⏰ تسليم: {order.delivery_date}
              </span>
            )}
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
          <div className="text-left">
            <div className="text-base font-black text-white font-mono">
              {Number(order.total_amount).toFixed(2)} <span className="text-xs text-amber-400">د.م</span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              مدفوع: <span className="text-emerald-400">{Number(order.amount_paid).toFixed(2)}</span> | باقي:{' '}
              <span className={Number(order.remaining_amount) > 0 ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                {Number(order.remaining_amount).toFixed(2)}
              </span>
            </div>
          </div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${paymentBadge.color}`}
          >
            {paymentBadge.label}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {WORKFLOW_STAGES.map((stage) => {
          const isActive = currentStage.key === stage.key
          return (
            <button
              key={stage.key}
              type="button"
              disabled={loading}
              onClick={() => handleOrderWorkflowStageChange(stage.key)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                isActive
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                  : 'bg-[#090D0B] text-slate-400 border-emerald-950/70 hover:text-white hover:border-amber-500/40'
              }`}
            >
              {stage.emoji} {stage.label}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-950/60">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaymentsOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <CreditCard size={14} />
            <span>الدفعات ({Number(order.remaining_amount) > 0 ? 'إضافة دفعة' : 'مؤدى'})</span>
          </button>

          <InvoiceButton order={order as any} shop={shop} />

          {order.status !== 'delivered' && (
            <button
              type="button"
              disabled={loading}
              onClick={handleAdvanceStatus}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-all cursor-pointer"
            >
              {order.status === 'ready' ? 'تسليم الطلبية ✅' : 'تحديد كـ جاهز ✨'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-emerald-900/60 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <span>{expanded ? 'إخفاء التفاصيل' : 'التفاصيل والمقاسات'}</span>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleDeleteOrder}
            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 cursor-pointer"
            title="حذف الطلبية"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pt-3 border-t border-emerald-950/70 space-y-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSendWhatsAppConfirm}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle size={13} />
              <span>تأكيد الطلبية</span>
              {!isPro && <Gem size={11} className="text-amber-400" />}
            </button>
            <button
              type="button"
              onClick={handleSendWhatsAppFitting}
              className="px-3 py-1.5 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 border border-pink-500/30 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar size={13} />
              <span>موعد التجربة</span>
              {!isPro && <Gem size={11} className="text-amber-400" />}
            </button>
            <button
              type="button"
              onClick={handleSendWhatsAppReady}
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle size={13} />
              <span>الطلبية جاهزة</span>
              {!isPro && <Gem size={11} className="text-amber-400" />}
            </button>
            {Number(order.remaining_amount) > 0 && (
              <button
                type="button"
                onClick={handleSendWhatsAppDebtReminder}
                className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <MessageCircle size={13} />
                <span>تذكير بالباقي</span>
                {!isPro && <Gem size={11} className="text-amber-400" />}
              </button>
            )}
          </div>

          {(order.fabric_source || order.fabric_meters || order.fabric_color || order.model_notes) && (
            <div className="rounded-xl bg-[#090D0B] border border-emerald-950/70 p-3 space-y-1.5">
              <div className="font-bold text-amber-400 flex items-center gap-1.5">
                <Scissors size={13} />
                <span>تفاصيل القماش والموديل</span>
              </div>
              <div className="flex flex-wrap gap-3 text-slate-300">
                <span>
                  مصدر القماش:{' '}
                  <strong className="text-white">
                    {order.fabric_source === 'tailor' ? 'من عند الخياط' : 'من عند الزبون'}
                  </strong>
                </span>
                {Number(order.fabric_meters || 0) > 0 && (
                  <span>
                    الكمية: <strong className="text-white">{order.fabric_meters} متر</strong>
                  </span>
                )}
                {order.fabric_color && (
                  <span>
                    اللون: <strong className="text-white">{order.fabric_color}</strong>
                  </span>
                )}
              </div>
              {order.model_notes && (
                <p className="text-slate-400">ملاحظات الموديل: {order.model_notes}</p>
              )}
            </div>
          )}

          {modelPhotos.length > 0 && (
            <div className="space-y-2">
              <div className="font-bold text-slate-300 flex items-center gap-1.5">
                <ImageIcon size={13} className="text-amber-400" />
                <span>صور الموديل المرجعية ({modelPhotos.length})</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {modelPhotos.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPreviewPhoto(url)}
                    className="w-16 h-16 rounded-xl overflow-hidden border border-emerald-900/70 hover:border-amber-400 transition-all cursor-pointer"
                  >
                    <img src={url} alt={`Model ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {order.measurements && Object.values(order.measurements).some(Boolean) && (
            <div className="rounded-xl bg-[#090D0B] border border-emerald-950/70 p-3 space-y-2">
              <div className="font-bold text-amber-400 flex items-center gap-1.5">
                <Ruler size={13} />
                <span>المقاسات المسجلة</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(order.measurements).map(([k, v]) => {
                  if (!v) return null
                  return (
                    <div
                      key={k}
                      className="px-2.5 py-1.5 rounded-lg bg-[#101714] border border-emerald-950/60 flex items-center justify-between"
                    >
                      <span className="text-slate-400 text-[11px]">
                        {ALL_MEASUREMENT_LABELS[k] || k}
                      </span>
                      <span className="font-mono font-bold text-white">{v}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="font-bold text-slate-300">القطع والخدمات</div>
            <div className="space-y-2">
              {(order.order_items || []).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-[#090D0B] border border-emerald-950/70"
                >
                  <div>
                    <span className={`font-bold ${item.is_delivered ? 'line-through text-slate-500' : 'text-white'}`}>
                      {item.quantity}x {item.service_name}
                    </span>
                    <span className="mr-2 font-mono text-amber-400">
                      {(item.price * item.quantity).toFixed(2)} د.م
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={item.workshop_stage || 'received'}
                      onChange={(e) => handleItemStageChange(item.id, e.target.value)}
                      className="px-2 py-1 rounded-lg bg-[#101714] border border-emerald-900/60 text-[11px] text-slate-200"
                    >
                      {ITEM_STAGES.map((st) => (
                        <option key={st.key} value={st.key}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      defaultValue={item.artisan_name || ''}
                      placeholder="اسم المعلم..."
                      onBlur={(e) => handleArtisanSave(item.id, e.target.value)}
                      className="w-28 px-2 py-1 rounded-lg bg-[#101714] border border-emerald-900/60 text-[11px] text-white placeholder-slate-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {order.notes && (
            <div className="p-2.5 rounded-xl bg-amber-500/5 border border-amber-500/20 text-slate-300">
              📝 ملاحظات: {order.notes}
            </div>
          )}
        </div>
      )}

      <PartialDeliveryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        orderItems={order.order_items || []}
        onConfirm={async (selectedItemIds, deliveredTo) => {
          setLoading(true)
          const nowIso = new Date().toISOString()
          const allItems = order.order_items || []
          const alreadyDelivered = allItems.filter((i) => i.is_delivered).map((i) => i.id)
          const totalDeliveredCount = new Set([...alreadyDelivered, ...selectedItemIds]).size
          const allDone = totalDeliveredCount >= allItems.length

          if (!isBrowserOnline()) {
            await db.orders.update(order.id, {
              status: allDone ? 'delivered' : order.status,
              workflow_stage: allDone ? 'delivered' : order.workflow_stage || 'ready',
              updated_at: nowIso,
              _dirty: 1,
            })
            await enqueueSync('orders', 'update', order.id, {
              id: order.id,
              status: allDone ? 'delivered' : order.status,
              workflow_stage: allDone ? 'delivered' : order.workflow_stage || 'ready',
              delivered_to: deliveredTo,
            })
            setLoading(false)
            setIsModalOpen(false)
            onUpdate()
            return
          }

          if (selectedItemIds.length > 0) {
            await supabase
              .from('order_items')
              .update({
                is_delivered: true,
                delivered_at: nowIso,
                delivered_to: deliveredTo,
              })
              .in('id', selectedItemIds)
          }

          if (allDone) {
            await supabase
              .from('orders')
              .update({
                status: 'delivered',
                workflow_stage: 'delivered',
                delivered_to: deliveredTo,
              })
              .eq('id', order.id)
          } else {
            await supabase
              .from('orders')
              .update({
                delivered_to: deliveredTo,
              })
              .eq('id', order.id)
          }

          setLoading(false)
          setIsModalOpen(false)
          onUpdate()
          router.refresh()
        }}
      />

      <OrderPaymentsModal
        isOpen={isPaymentsOpen}
        onClose={() => setIsPaymentsOpen(false)}
        order={order}
        onPaymentAdded={() => {
          onUpdate()
          router.refresh()
        }}
      />

      {previewPhoto && (
        <div
          className="fixed inset-0 z-[110] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewPhoto(null)}
            className="absolute top-4 left-4 p-2 rounded-full bg-slate-900 text-white"
          >
            <X size={20} />
          </button>
          <img
            src={previewPhoto}
            alt="صورة الموديل"
            className="max-w-full max-h-[85vh] rounded-2xl border border-amber-500/40 object-contain"
          />
        </div>
      )}
    </div>
  )
}