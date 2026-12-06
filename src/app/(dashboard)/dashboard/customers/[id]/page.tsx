'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowRight,
  User,
  Phone,
  MapPin,
  CreditCard,
  ShoppingBag,
  Loader2,
  Ruler,
  Plus,
  Copy,
  Save,
  CheckCircle2,
  Edit3,
  MessageCircle,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CustomerMeasurementRow, CustomerRow } from '@/lib/types/database'
import {
  ALL_MEASUREMENT_LABELS,
  GarmentType,
  getGarmentLabel,
  getStageMeta,
  getPaymentStatusLabel,
  formatWhatsAppPhone,
} from '@/lib/tailoring'
import MeasurementModal from '@/components/orders/MeasurementModal'
import OrderPaymentsModal from '@/components/orders/OrderPaymentsModal'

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

  const [loading, setLoading] = useState(true)
  const [shopId, setShopId] = useState<string | null>(null)
  const [customer, setCustomer] = useState<CustomerRow | null>(null)
  const [fallbackInfo, setFallbackInfo] = useState({ name: '', phone: '' })
  const [orders, setOrders] = useState<any[]>([])
  const [measurementsHistory, setMeasurementsHistory] = useState<CustomerMeasurementRow[]>([])
  const [activeTab, setActiveTab] = useState<'orders' | 'measurements'>('orders')

  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editCity, setEditCity] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [isMeasModalOpen, setIsMeasModalOpen] = useState(false)
  const [measGarmentType, setMeasGarmentType] = useState<GarmentType>('djellaba_caftan')
  const [measValues, setMeasValues] = useState<Record<string, string>>({})
  const [measNotes, setMeasNotes] = useState('')
  const [savingMeas, setSavingMeas] = useState(false)

  const [paymentOrder, setPaymentOrder] = useState<any | null>(null)

  const fetchCustomerData = async () => {
    if (!id) return
    setLoading(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data: shopData } = await supabase
        .from('shops')
        .select('id')
        .eq('owner_id', user.id)
        .single()
      if (shopData) setShopId(shopData.id)

      const rawParam = decodeURIComponent(String(id).trim())

      if (rawParam.startsWith('order-')) {
        const orderId = rawParam.replace('order-', '')
        const { data: singleOrder } = await supabase
          .from('orders')
          .select(`*, order_items (*)`)
          .eq('id', orderId)
          .maybeSingle()

        if (singleOrder) {
          setFallbackInfo({
            name: singleOrder.customer_name || 'زبون عابر',
            phone: singleOrder.customer_phone || 'بدون هاتف',
          })
          setOrders([singleOrder])
        }
        setLoading(false)
        return
      }

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawParam)
      let foundCustomer: CustomerRow | null = null

      if (isUuid) {
        const { data: cData } = await supabase
          .from('customers')
          .select('*')
          .eq('id', rawParam)
          .maybeSingle()
        if (cData) foundCustomer = cData as CustomerRow
      } else if (shopData) {
        const { data: cByPhone } = await supabase
          .from('customers')
          .select('*')
          .eq('shop_id', shopData.id)
          .or(`phone.eq.${rawParam},name.eq.${rawParam}`)
          .limit(1)
          .maybeSingle()
        if (cByPhone) foundCustomer = cByPhone as CustomerRow
      }

      if (foundCustomer) {
        setCustomer(foundCustomer)
        setEditName(foundCustomer.name)
        setEditPhone(foundCustomer.phone || '')
        setEditCity(foundCustomer.city || '')
        setEditNotes(foundCustomer.notes || '')

        const { data: custOrders } = await supabase
          .from('orders')
          .select(`*, order_items (*)`)
          .eq('shop_id', foundCustomer.shop_id)
          .or(
            foundCustomer.phone
              ? `customer_id.eq.${foundCustomer.id},customer_phone.eq.${foundCustomer.phone}`
              : `customer_id.eq.${foundCustomer.id},customer_name.eq.${foundCustomer.name}`
          )
          .order('created_at', { ascending: false })

        setOrders(custOrders || [])

        const { data: measData } = await supabase
          .from('customer_measurements')
          .select('*')
          .eq('shop_id', foundCustomer.shop_id)
          .or(
            foundCustomer.phone
              ? `customer_id.eq.${foundCustomer.id},customer_phone.eq.${foundCustomer.phone}`
              : `customer_id.eq.${foundCustomer.id},customer_name.eq.${foundCustomer.name}`
          )
          .order('measured_at', { ascending: false })

        setMeasurementsHistory((measData as CustomerMeasurementRow[]) || [])
      }
    } catch (err) {
      console.error('Error loading customer profile:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCustomerData()
  }, [id])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer || !editName.trim()) return
    setSavingProfile(true)
    const { error } = await supabase
      .from('customers')
      .update({
        name: editName.trim(),
        phone: editPhone.trim() || null,
        city: editCity.trim() || null,
        notes: editNotes.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', customer.id)

    setSavingProfile(false)
    if (!error) {
      setIsEditingProfile(false)
      fetchCustomerData()
    } else {
      alert(`تعذر تحديث بيانات الزبون: ${error.message}`)
    }
  }

  const handleSaveNewMeasurementVersion = async () => {
    if (!customer || !shopId) return
    if (!Object.values(measValues).some(Boolean)) {
      alert('المرجو إدخال قياس واحد على الأقل.')
      return
    }
    setSavingMeas(true)
    const { error } = await supabase.from('customer_measurements').insert({
      shop_id: shopId,
      customer_id: customer.id,
      customer_name: customer.name,
      customer_phone: customer.phone,
      garment_type: measGarmentType,
      label: `قياس ${getGarmentLabel(measGarmentType)}`,
      measurements: measValues,
      notes: measNotes.trim() || null,
      measured_at: new Date().toISOString(),
    })
    setSavingMeas(false)

    if (!error) {
      setIsMeasModalOpen(false)
      setMeasValues({})
      setMeasNotes('')
      fetchCustomerData()
    } else {
      alert(`تعذر حفظ القياس: ${error.message}`)
    }
  }

  const handleCopyMeasurementToNew = (row: CustomerMeasurementRow) => {
    setMeasGarmentType((row.garment_type as GarmentType) || 'djellaba_caftan')
    setMeasValues({ ...(row.measurements || {}) })
    setMeasNotes(row.notes || '')
    setIsMeasModalOpen(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20" dir="rtl">
        <Loader2 className="animate-spin text-amber-400" size={26} />
      </div>
    )
  }

  const displayName = customer?.name || fallbackInfo.name || 'زبون'
  const displayPhone = customer?.phone || fallbackInfo.phone || ''
  const totalSpent = orders.reduce((acc, o) => acc + Number(o.total_amount || 0), 0)
  const totalDebt = orders.reduce((acc, o) => acc + Number(o.remaining_amount || 0), 0)

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 w-full max-w-full min-w-0 text-slate-100" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.push('/dashboard/customers')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-amber-400 cursor-pointer"
        >
          <ArrowRight size={16} />
          <span>العودة لقائمة الزبناء</span>
        </button>
      </div>

      <div className="bg-[#101714] border border-emerald-950/70 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center font-black text-lg shrink-0">
              <User size={22} />
            </div>
            <div>
              <h1 className="text-lg font-black text-white">{displayName}</h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-0.5">
                {displayPhone && (
                  <span dir="ltr" className="flex items-center gap-1 font-mono text-slate-200">
                    <Phone size={12} className="text-emerald-400" />
                    {displayPhone}
                  </span>
                )}
                {customer?.city && (
                  <span className="flex items-center gap-1 text-amber-300">
                    <MapPin size={12} />
                    {customer.city}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {displayPhone && (
              <a
                href={`https://wa.me/${formatWhatsAppPhone(displayPhone)}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5"
              >
                <MessageCircle size={14} />
                <span>واتساب</span>
              </a>
            )}
            {customer && (
              <button
                type="button"
                onClick={() => setIsEditingProfile(!isEditingProfile)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 size={14} />
                <span>تعديل البروفايل</span>
              </button>
            )}
          </div>
        </div>

        {customer?.notes && !isEditingProfile && (
          <div className="p-3 rounded-xl bg-[#090D0B] border border-emerald-950/70 text-xs text-slate-300">
            📝 {customer.notes}
          </div>
        )}

        {isEditingProfile && customer && (
          <form
            onSubmit={handleSaveProfile}
            className="p-3.5 rounded-xl bg-[#090D0B] border border-amber-500/30 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="الاسم"
                className="px-3 py-2 rounded-xl bg-[#101714] border border-emerald-900/60 text-xs text-white"
              />
              <input
                type="tel"
                dir="ltr"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="الهاتف"
                className="px-3 py-2 rounded-xl bg-[#101714] border border-emerald-900/60 text-xs text-white font-mono text-right"
              />
              <input
                type="text"
                value={editCity}
                onChange={(e) => setEditCity(e.target.value)}
                placeholder="المدينة"
                className="px-3 py-2 rounded-xl bg-[#101714] border border-emerald-900/60 text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="ملاحظات..."
              className="w-full px-3 py-2 rounded-xl bg-[#101714] border border-emerald-900/60 text-xs text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs text-slate-300 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <Save size={13} />
                <span>حفظ التعديلات</span>
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-emerald-950/70">
          <div className="p-3 rounded-xl bg-[#090D0B] border border-emerald-950/70">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <ShoppingBag size={12} className="text-amber-400" />
              <span>الطلبيات</span>
            </div>
            <div className="text-base font-black text-white mt-0.5">{orders.length}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#090D0B] border border-emerald-950/70">
            <div className="text-[11px] text-slate-400">مجموع المعاملات</div>
            <div className="text-base font-black text-emerald-400 font-mono mt-0.5">
              {totalSpent.toFixed(2)} <span className="text-[10px]">د.م</span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#090D0B] border border-emerald-950/70">
            <div className="text-[11px] text-slate-400">الباقي / الكريدي</div>
            <div
              className={`text-base font-black font-mono mt-0.5 ${
                totalDebt > 0 ? 'text-rose-400' : 'text-slate-400'
              }`}
            >
              {totalDebt.toFixed(2)} <span className="text-[10px]">د.م</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 bg-[#101714] p-1 rounded-xl border border-emerald-950/70">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              activeTab === 'orders' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            الطلبيات ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('measurements')}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              activeTab === 'measurements'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            سجل المقاسات ({measurementsHistory.length})
          </button>
        </div>

        {customer && (
          <button
            type="button"
            onClick={() => {
              setMeasValues({})
              setMeasNotes('')
              setIsMeasModalOpen(true)
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} />
            <span>إضافة قياس جديد</span>
          </button>
        )}
      </div>

      {activeTab === 'orders' ? (
        <div className="space-y-2.5">
          {orders.length === 0 ? (
            <div className="bg-[#101714] rounded-2xl border border-emerald-950/70 p-8 text-center text-xs text-slate-400">
              لا توجد طلبيات مسجلة لهذا الزبون بعد.
            </div>
          ) : (
            orders.map((o) => {
              const stage = getStageMeta(o.workflow_stage || o.status)
              const payBadge = getPaymentStatusLabel(
                Number(o.total_amount || 0),
                Number(o.amount_paid || 0)
              )
              return (
                <div
                  key={o.id}
                  className="bg-[#101714] border border-emerald-950/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold text-amber-400">
                        #{String(o.order_number || '').padStart(3, '0')}
                      </span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${stage.color}`}>
                        {stage.emoji} {stage.label}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${payBadge.color}`}>
                        {payBadge.label}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {formatDateTimeClean(o.created_at)} — {getGarmentLabel(o.garment_type)}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-left font-mono text-xs">
                      <div className="font-bold text-white">
                        {Number(o.total_amount).toFixed(2)} د.م
                      </div>
                      <div className="text-rose-400">
                        الباقي: {Number(o.remaining_amount).toFixed(2)} د.م
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPaymentOrder(o)}
                      className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <CreditCard size={13} />
                      <span>الدفعات</span>
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {measurementsHistory.length === 0 ? (
            <div className="bg-[#101714] rounded-2xl border border-emerald-950/70 p-8 text-center text-xs text-slate-400">
              لا توجد مقاسات مسجلة لهذا الزبون بعد.
            </div>
          ) : (
            measurementsHistory.map((m, idx) => (
              <div
                key={m.id}
                className="bg-[#101714] border border-emerald-950/70 rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Ruler size={15} className="text-amber-400" />
                    <span className="font-bold text-sm text-white">
                      {getGarmentLabel(m.garment_type)}
                    </span>
                    {idx === 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        أحدث قياس
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-slate-400">
                      {formatDateTimeClean(m.measured_at || m.created_at)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyMeasurementToNew(m)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy size={12} />
                    <span>نسخ وتعديل لقياس جديد</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {Object.entries(m.measurements || {}).map(([k, v]) => {
                    if (!v) return null
                    return (
                      <div
                        key={k}
                        className="px-2.5 py-1.5 rounded-xl bg-[#090D0B] border border-emerald-950/70 flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-400">{ALL_MEASUREMENT_LABELS[k] || k}</span>
                        <span className="font-mono font-bold text-white">{v}</span>
                      </div>
                    )
                  })}
                </div>

                {m.notes && (
                  <p className="text-xs text-slate-400">📝 {m.notes}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {isMeasModalOpen && (
        <div className="relative">
          <MeasurementModal
            isOpen={isMeasModalOpen}
            onClose={() => {
              if (Object.values(measValues).some(Boolean)) {
                handleSaveNewMeasurementVersion()
              } else {
                setIsMeasModalOpen(false)
              }
            }}
            garmentType={measGarmentType}
            onGarmentTypeChange={setMeasGarmentType}
            measurements={measValues}
            onMeasurementsChange={setMeasValues}
            measurementNotes={measNotes}
            onMeasurementNotesChange={setMeasNotes}
          />
          {savingMeas && (
            <div className="fixed inset-0 z-[120] bg-black/50 flex items-center justify-center">
              <Loader2 className="animate-spin text-amber-400" size={28} />
            </div>
          )}
        </div>
      )}

      {paymentOrder && (
        <OrderPaymentsModal
          isOpen={!!paymentOrder}
          onClose={() => setPaymentOrder(null)}
          order={paymentOrder}
          onPaymentAdded={fetchCustomerData}
        />
      )}
    </div>
  )
}