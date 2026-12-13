'use client'

import { useState, useEffect, useRef } from 'react'
import { X, Plus, Trash2, Loader2, Pencil, Search, ChevronDown, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import {
  db,
  generateLocalId,
  enqueueSync,
  isBrowserOnline,
} from '@/lib/db'

interface Service {
  id: string
  name: string
  service_type: 'traditional' | 'modern' | 'embroidery' | 'alterations' | 'home_decor'
  price: number
}

interface OrderItem {
  service_id: string
  service_name: string
  quantity: number
  price: number
  color: string
  process_type: 'traditional' | 'modern' | 'embroidery' | 'alterations' | 'home_decor'
}

interface Customer {
  name: string
  phone: string | null
}

const colors = [
  { name: 'أبيض', hex: '#ffffff', border: true },
  { name: 'أسود', hex: '#000000' },
  { name: 'أحمر', hex: '#dc2626' },
  { name: 'أزرق', hex: '#2563eb' },
  { name: 'أخضر', hex: '#16a34a' },
  { name: 'أصفر', hex: '#eab308' },
  { name: 'بني', hex: '#92400e' },
  { name: 'بيج', hex: '#d4c5a0' },
  { name: 'رمادي', hex: '#6b7280' },
  { name: 'وردي', hex: '#ec4899' },
  { name: 'بنفسجي', hex: '#9333ea' },
  { name: 'كحلي', hex: '#1e3a5f' },
]

const cleanArabic = (str: string) => {
  if (!str) return ''
  return str
    .trim()
    .replace(/[أإآأ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
}

function SearchableCustomerSelect({
  customers,
  selectedName,
  onChange,
}: {
  customers: Customer[]
  selectedName: string
  onChange: (customer: Customer) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const filteredCustomers = customers.filter(c => {
    if (!c.name) return false
    return cleanArabic(c.name).includes(cleanArabic(search))
  })

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative flex-1" ref={containerRef}>
      <div
        onClick={() => {
          setIsOpen(!isOpen)
          setSearch('')
        }}
        className="flex items-center justify-between text-sm bg-white border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:border-gray-300 focus-within:border-blue-500 transition-all select-none h-[38px]"
      >
        <span className={selectedName ? 'text-gray-900 font-medium' : 'text-gray-400'}>
          {selectedName || 'اختر الزبون أو ابحث...'}
        </span>
        <ChevronDown size={16} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute top-full right-0 left-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-50 bg-gray-50/50">
            <Search size={14} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="اكتب اسم الزبون للبحث..."
              className="w-full text-xs bg-transparent border-none outline-none text-gray-900 p-0 focus:ring-0"
              autoFocus
            />
          </div>

          <div className="max-h-56 overflow-y-auto py-1">
            {search.trim() && !customers.some(c => cleanArabic(c.name) === cleanArabic(search)) && (
              <div
                onClick={() => {
                  onChange({ name: search.trim(), phone: '' })
                  setIsOpen(false)
                }}
                className="px-3 py-2 text-xs text-blue-600 bg-blue-50/50 hover:bg-blue-50 cursor-pointer transition-colors flex items-center gap-1 font-medium"
              >
                <Plus size={12} /> إضافة كزبون جديد: "{search.trim()}"
              </div>
            )}

            {filteredCustomers.length === 0 && !search.trim() ? (
              <div className="text-center py-4 text-xs text-gray-400">لا توجد نتائج مطابقة 🔍</div>
            ) : (
              filteredCustomers.map((c, idx) => (
                <div
                  key={`${c.name}-${idx}`}
                  onClick={() => {
                    onChange(c)
                    setIsOpen(false)
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors flex items-center justify-between ${
                    c.name === selectedName
                      ? 'bg-blue-50 text-blue-600 font-semibold'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <User size={14} className="text-gray-400" />
                    <span>{c.name}</span>
                  </div>
                  {c.phone && <span className="text-xs text-gray-400 font-mono">{c.phone}</span>}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function SearchableServiceSelect({
  services,
  selectedId,
  processType,
  onChange,
}: {
  services: Service[]
  selectedId: string
  processType: 'traditional' | 'modern' | 'embroidery' | 'alterations' | 'home_decor'
  onChange: (serviceId: string) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedService = services.find(s => s.id === selectedId)

  const filteredServices = services.filter(s => {
    if (s.service_type !== processType) return false
    return cleanArabic(s.name).includes(cleanArabic(search))
  })

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative flex-1" ref={containerRef}>
      <div
        onClick={() => {
          setIsOpen(!isOpen)
          setSearch('')
        }}
        className="flex items-center justify-between text-sm bg-white border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:border-gray-300 focus-within:border-blue-500 transition-all select-none h-[38px]"
      >
        <span className={selectedService ? 'text-gray-900 font-medium' : 'text-gray-400'}>
          {selectedService ? `${selectedService.name} — ${selectedService.price} د.م` : 'اختر القطعة/اللباس...'}
        </span>
        <ChevronDown size={16} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute top-full right-0 left-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-50 bg-gray-50/50">
            <Search size={14} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="اكتب اسم اللباس..."
              className="w-full text-xs bg-transparent border-none outline-none text-gray-900 p-0 focus:ring-0"
              autoFocus
            />
          </div>

          <div className="max-h-56 overflow-y-auto py-1">
            {filteredServices.length === 0 ? (
              <div className="text-center py-4 text-xs text-gray-400">لا توجد نتائج مطابقة 🔍</div>
            ) : (
              filteredServices.map(s => (
                <div
                  key={s.id}
                  onClick={() => {
                    onChange(s.id)
                    setIsOpen(false)
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors flex items-center justify-between ${
                    s.id === selectedId
                      ? 'bg-blue-50 text-blue-600 font-semibold'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span>{s.name}</span>
                  <span className={`font-mono text-xs ${s.id === selectedId ? 'text-blue-600' : 'text-gray-400'}`}>
                    {s.price} د.م
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function NewOrderModal({ shopId, onClose }: { shopId: string; onClose: () => void }) {
  const router = useRouter()
  const supabase = createClient()

  const [isMounted, setIsMounted] = useState(false)
  const [services, setServices] = useState<Service[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    amount_paid: '',
    delivery_date: '',
  })

  const [items, setItems] = useState<OrderItem[]>([
    { service_id: '', service_name: '', quantity: 1, price: 0, color: '', process_type: 'traditional' }
  ])
  const [customColorOpen, setCustomColorOpen] = useState<number | null>(null)

  useEffect(() => {
    setIsMounted(true)

    const loadData = async () => {
      try {
        if (isBrowserOnline()) {
          const { data } = await supabase
            .from('services')
            .select('*')
            .eq('shop_id', shopId)

          const fetchedServices = (data || []) as Service[]
          setServices(fetchedServices)

          const match = fetchedServices.find(s => s.service_type === 'traditional') || fetchedServices[0]
          if (match) {
            setItems([{
              service_id: match.id,
              service_name: match.name,
              quantity: 1,
              price: match.price,
              color: '',
              process_type: 'traditional'
            }])
          }

          const { data: custData } = await supabase
            .from('customer_summary_view')
            .select('customer_name, customer_phone')
            .eq('shop_id', shopId)

          if (custData) {
            setCustomers(custData.map(item => ({
              name: item.customer_name,
              phone: item.customer_phone
            })))
            return
          }
        }

        const localCusts = await db.customers.toArray()
        if (localCusts.length > 0) {
          setCustomers(localCusts.map(c => ({ name: c.full_name, phone: c.phone || null })))
        }
      } catch (_) {}
    }

    void loadData()
  }, [shopId])

  if (!isMounted) return null

  const addItem = () => {
    const match = services.find(s => s.service_type === 'traditional') || services[0]
    setItems(prev => [...prev, {
      service_id: match ? match.id : '',
      service_name: match ? match.name : '',
      quantity: 1,
      price: match ? match.price : 0,
      color: '',
      process_type: 'traditional',
    }])
  }

  const updateProcessType = (index: number, type: 'traditional' | 'modern' | 'embroidery' | 'alterations' | 'home_decor') => {
    const match = services.find(s => s.service_type === type) || services[0]

    setItems(prev => prev.map((item, i) =>
      i === index ? {
        ...item,
        process_type: type,
        service_id: match ? match.id : '',
        service_name: match ? match.name : '',
        price: match ? match.price : 0
      } : item
    ))
  }

  const updateItem = (index: number, serviceId: string) => {
    const svc = services.find(s => s.id === serviceId)
    if (!svc) return
    setItems(prev => prev.map((item, i) =>
      i === index ? { ...item, service_id: svc.id, service_name: svc.name, price: svc.price } : item
    ))
  }

  const updateQty = (index: number, qty: number) => {
    setItems(prev => prev.map((item, i) =>
      i === index ? { ...item, quantity: Math.max(1, qty) } : item
    ))
  }

  const updateColor = (index: number, color: string) => {
    setItems(prev => prev.map((item, i) =>
      i === index ? { ...item, color: item.color === color ? '' : color } : item
    ))
  }

  const setCustomColor = (index: number, color: string) => {
    setItems(prev => prev.map((item, i) =>
      i === index ? { ...item, color } : item
    ))
  }

  const removeItem = (index: number) => {
    if (items.length === 1) return
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0 || !items[0].service_id) return
    setLoading(true)

    const nowIso = new Date().toISOString()
    const orderId = generateLocalId('ord')
    const paidVal = parseFloat(form.amount_paid) || 0
    const remainingVal = Math.max(0, totalAmount - paidVal)
    const resolvedShopId = shopId || 'offline-shop'

    try {
      await db.orders.put({
        id: orderId,
        shop_id: resolvedShopId,
        customer_id: generateLocalId('cust'),
        garment_type: items[0]?.service_name || null,
        status: 'pending',
        total_amount: totalAmount,
        paid_amount: paidVal,
        remaining_amount: remainingVal,
        delivery_date: form.delivery_date || null,
        notes: form.customer_name,
        created_at: nowIso,
        updated_at: nowIso,
        _dirty: 1,
      })

      if (!isBrowserOnline()) {
        await enqueueSync('orders', 'insert', orderId, {
          id: orderId,
          shop_id: resolvedShopId,
          customer_name: form.customer_name,
          customer_phone: form.customer_phone || null,
          total_amount: totalAmount,
          amount_paid: paidVal,
          delivery_date: form.delivery_date || null,
          status: 'pending',
          created_at: nowIso,
        })
        onClose()
        return
      }

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          shop_id: resolvedShopId,
          customer_name: form.customer_name,
          customer_phone: form.customer_phone || null,
          total_amount: totalAmount,
          amount_paid: paidVal,
          delivery_date: form.delivery_date || null,
          status: 'pending',
        })
        .select('id')
        .single()

      if (orderError) throw orderError

      const orderItems = items.map(item => ({
        order_id: order.id,
        service_id: item.service_id,
        service_name: item.service_name,
        quantity: item.quantity,
        price: item.price * item.quantity,
        color: item.color || null,
        service_type: item.process_type
      }))

      await supabase.from('order_items').insert(orderItems)
      await db.orders.update(orderId, { _dirty: 0 })

      router.refresh()
      onClose()
    } catch (err) {
      await enqueueSync('orders', 'insert', orderId, {
        id: orderId,
        shop_id: resolvedShopId,
        customer_name: form.customer_name,
        customer_phone: form.customer_phone || null,
        total_amount: totalAmount,
        amount_paid: paidVal,
        delivery_date: form.delivery_date || null,
        status: 'pending',
        created_at: nowIso,
      })
      onClose()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full lg:max-w-xl lg:rounded-2xl rounded-t-2xl max-h-[90vh] overflow-y-auto shadow-2xl" dir="rtl">
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-100 flex items-center justify-between z-30">
          <h3 className="font-bold text-gray-900 text-lg">طلب جديد</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">اسم الزبون *</label>
              <SearchableCustomerSelect
                customers={customers}
                selectedName={form.customer_name}
                onChange={(c) => setForm(p => ({ ...p, customer_name: c.name, customer_phone: c.phone || '' }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">الهاتف</label>
              <input
                type="tel"
                value={form.customer_phone}
                onChange={e => setForm(p => ({ ...p, customer_phone: e.target.value }))}
                placeholder="0661..."
                className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg outline-none"
                dir="ltr"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-medium text-gray-700">القطع والخدمات المطلوبة *</label>
              <button
                type="button"
                onClick={addItem}
                className="flex items-center gap-1 text-xs text-blue-600 font-medium hover:text-blue-700 bg-blue-50 px-2 py-1 rounded-md"
              >
                <Plus size={14} /> إضافة قطعة أخرى
              </button>
            </div>

            <div className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className="bg-gray-50 rounded-xl p-3.5 border border-gray-100 space-y-3 relative">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-500 mb-1.5">نوع العملية *</label>
                    <div className="grid grid-cols-5 gap-1 bg-gray-200/60 p-0.5 rounded-lg">
                      {['traditional', 'modern', 'embroidery', 'alterations', 'home_decor'].map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => updateProcessType(index, type as any)}
                          className={`py-1.5 text-[11px] font-medium rounded-md transition-all ${
                            item.process_type === type ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'
                          }`}
                        >
                          {type === 'traditional' && 'تقليدية'}
                          {type === 'modern' && 'عصرية'}
                          {type === 'embroidery' && 'طرز'}
                          {type === 'alterations' && 'إصلاح'}
                          {type === 'home_decor' && 'مفروشات'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <SearchableServiceSelect
                      services={services}
                      selectedId={item.service_id}
                      processType={item.process_type}
                      onChange={serviceId => updateItem(index, serviceId)}
                    />
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={e => updateQty(index, parseInt(e.target.value))}
                      className="w-14 text-sm bg-white border border-gray-200 rounded-lg px-1.5 py-2 text-center"
                    />
                    {items.length > 1 && (
                      <button type="button" onClick={() => removeItem(index)} className="text-red-400 hover:text-red-600 p-1">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {colors.map(c => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => updateColor(index, c.name)}
                          className={`w-5.5 h-5.5 rounded-full transition-all ${
                            item.color === c.name ? 'ring-2 ring-offset-2 ring-blue-500 scale-110' : 'hover:scale-105'
                          } ${c.border ? 'border border-gray-300' : ''}`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => setCustomColorOpen(customColorOpen === index ? null : index)}
                        className={`w-5.5 h-5.5 rounded-full border-2 border-dashed flex items-center justify-center ${
                          customColorOpen === index ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
                        }`}
                      >
                        <Pencil size={10} className="text-gray-500" />
                      </button>
                    </div>

                    {customColorOpen === index && (
                      <input
                        type="text"
                        value={item.color}
                        onChange={e => setCustomColor(index, e.target.value)}
                        placeholder="اكتب اللون المخصص هنا..."
                        className="mt-2 w-full text-xs bg-white border border-gray-200 rounded-lg px-3 py-1.5"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">الإجمالي</span>
              <span className="font-bold text-gray-900">{totalAmount.toFixed(2)} د.م</span>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">المبلغ المدفوع</label>
              <input
                type="number"
                min={0}
                max={totalAmount}
                value={form.amount_paid}
                onChange={e => setForm(p => ({ ...p, amount_paid: e.target.value }))}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg outline-none"
                dir="ltr"
              />
            </div>
            {form.amount_paid && parseFloat(form.amount_paid) < totalAmount && (
              <div className="flex justify-between text-sm">
                <span className="text-red-500 font-medium">الباقي (دين)</span>
                <span className="font-bold text-red-500">{(totalAmount - parseFloat(form.amount_paid)).toFixed(2)} د.م</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">موعد التسليم المتوقع</label>
            <input
              type="date"
              value={form.delivery_date}
              onChange={e => setForm(p => ({ ...p, delivery_date: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg outline-none"
              dir="ltr"
            />
          </div>

          <button
            type="submit"
            disabled={loading || items.length === 0 || !form.customer_name || !items[0].service_id}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : null}
            {loading ? 'جاري الحفظ...' : 'حفظ الطلب'}
          </button>
        </form>
      </div>
    </div>
  )
}