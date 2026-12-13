'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  db,
  generateLocalId,
  enqueueSync,
  isBrowserOnline,
} from '@/lib/db'
import {
  Users,
  Search,
  ChevronLeft,
  Clock,
  Calendar,
  Loader2,
  User,
  Plus,
  X,
  MapPin,
  Phone,
  CheckCircle2,
} from 'lucide-react'
import { CustomerRow } from '@/lib/types/database'

export default function CustomersPage() {
  const supabase = createClient()
  const [shopId, setShopId] = useState<string | null>(null)
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [walkInOrders, setWalkInOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'named' | 'walkin'>('named')
  const [walkInDateFilter, setWalkInDateFilter] = useState('')

  const [showAddModal, setShowAddModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newCity, setNewCity] = useState('')
  const [newNotes, setNewNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const cacheCustomersToLocal = async (
    rows: CustomerRow[],
    resolvedShopId: string
  ) => {
    try {
      if (!rows.length) return
      const nowIso = new Date().toISOString()
      await db.customers.bulkPut(
        rows.map((c) => ({
          id: c.id,
          shop_id: c.shop_id || resolvedShopId,
          full_name: c.name || '',
          phone: c.phone || null,
          notes:
            [c.city, c.notes].filter(Boolean).join(' — ') || null,
          measurements: null,
          created_at: c.created_at || nowIso,
          updated_at: nowIso,
          _dirty: 0,
        }))
      )
    } catch (err) {
      console.error('Error caching customers to Dexie:', err)
    }
  }

  const cacheWalkInsToLocal = async (
    rows: any[],
    resolvedShopId: string
  ) => {
    try {
      if (!rows.length) return
      const nowIso = new Date().toISOString()
      await db.orders.bulkPut(
        rows.map((o) => {
          const total = Number(o.total_amount) || 0
          const paid = Number(o.paid_amount ?? o.amount_paid) || 0
          const remaining =
            Number(o.remaining_amount) || Math.max(0, total - paid)
          return {
            id: String(o.id),
            shop_id: o.shop_id || resolvedShopId,
            customer_id: 'walkin',
            order_number: o.order_number ?? null,
            customer_name: 'زبون عابر',
            status: o.status || 'pending',
            total_amount: total,
            paid_amount: paid,
            remaining_amount: remaining,
            delivery_date: o.delivery_date || null,
            notes: 'زبون عابر',
            items: [],
            created_at: o.created_at || nowIso,
            updated_at: o.updated_at || o.created_at || nowIso,
            _dirty: 0,
          }
        })
      )
    } catch (err) {
      console.error('Error caching walk-in orders to Dexie:', err)
    }
  }

  const loadCustomersFromLocal = async () => {
    try {
      const localCusts = await db.customers.toArray()
      const mappedCusts: CustomerRow[] = localCusts
        .filter((c) => c.full_name && c.full_name !== 'زبون عابر')
        .map((c) => ({
          id: c.id,
          shop_id: c.shop_id,
          name: c.full_name,
          phone: c.phone || null,
          city: null,
          notes: c.notes || null,
          created_at: c.created_at,
          updated_at: c.updated_at || c.created_at,
        }))
        .sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', 'ar')
        )

      setCustomers(mappedCusts)

      const localOrders = await db.orders.toArray()
      const sortedOrders = [...localOrders].sort((a, b) =>
        String(b.created_at || '').localeCompare(
          String(a.created_at || '')
        )
      )
      const mappedWalkIns = sortedOrders
        .filter(
          (o) =>
            o.notes === 'زبون عابر' ||
            o.customer_name === 'زبون عابر' ||
            o.customer_id?.startsWith('walkin')
        )
        .slice(0, 100)
        .map((o, idx) => ({
          id: o.id,
          order_number: o.order_number ?? idx + 1,
          customer_name: 'زبون عابر',
          total_amount: Number(o.total_amount) || 0,
          created_at: o.created_at,
        }))

      setWalkInOrders(mappedWalkIns)
    } catch (err) {
      console.error('Error loading local customers:', err)
    }
  }

  const fetchCustomersData = async () => {
    setLoading(true)
    if (!isBrowserOnline()) {
      await loadCustomersFromLocal()
      setLoading(false)
      return
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        await loadCustomersFromLocal()
        setLoading(false)
        return
      }

      const { data: shopData } = await supabase
        .from('shops')
        .select('id')
        .eq('owner_id', user.id)
        .single()

      if (!shopData) {
        await loadCustomersFromLocal()
        setLoading(false)
        return
      }
      setShopId(shopData.id)

      const { data: customersData, error } = await supabase
        .from('customers')
        .select('*')
        .eq('shop_id', shopData.id)
        .order('name', { ascending: true })

      if (!error && customersData) {
        const typedCustomers = customersData as CustomerRow[]
        setCustomers(typedCustomers)
        await cacheCustomersToLocal(typedCustomers, shopData.id)
      } else {
        await loadCustomersFromLocal()
      }

      const { data: walkIns } = await supabase
        .from('orders')
        .select('id, order_number, customer_name, total_amount, created_at')
        .eq('shop_id', shopData.id)
        .eq('customer_name', 'زبون عابر')
        .order('created_at', { ascending: false })
        .limit(100)

      if (walkIns) {
        setWalkInOrders(walkIns)
        await cacheWalkInsToLocal(walkIns, shopData.id)
      }
    } catch (err) {
      console.error('Error fetching customers:', err)
      await loadCustomersFromLocal()
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchCustomersData()
  }, [])

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')

    if (!newName.trim()) {
      setFormError('المرجو إدخال اسم الزبون.')
      return
    }

    setSaving(true)
    const nowIso = new Date().toISOString()
    const resolvedShopId = shopId || 'offline-shop'
    const customerId = generateLocalId('cust')

    try {
      await db.customers.put({
        id: customerId,
        shop_id: resolvedShopId,
        full_name: newName.trim(),
        phone: newPhone.trim() || null,
        notes:
          [newCity.trim(), newNotes.trim()].filter(Boolean).join(' — ') ||
          null,
        measurements: null,
        created_at: nowIso,
        updated_at: nowIso,
        _dirty: 1,
      })

      if (!isBrowserOnline() || resolvedShopId === 'offline-shop') {
        await enqueueSync('customers', 'insert', customerId, {
          id: customerId,
          shop_id: resolvedShopId,
          name: newName.trim(),
          phone: newPhone.trim() || null,
          city: newCity.trim() || null,
          notes: newNotes.trim() || null,
        })

        setNewName('')
        setNewPhone('')
        setNewCity('')
        setNewNotes('')
        setShowAddModal(false)
        await loadCustomersFromLocal()
        setSaving(false)
        return
      }

      const { error } = await supabase.from('customers').insert({
        shop_id: resolvedShopId,
        name: newName.trim(),
        phone: newPhone.trim() || null,
        city: newCity.trim() || null,
        notes: newNotes.trim() || null,
      })

      if (error) {
        if (error.code === '23505') {
          setFormError('رقم الهاتف هذا مسجل مسبقاً لزبون آخر في محلك.')
          setSaving(false)
          return
        }
        await enqueueSync('customers', 'insert', customerId, {
          id: customerId,
          shop_id: resolvedShopId,
          name: newName.trim(),
          phone: newPhone.trim() || null,
          city: newCity.trim() || null,
          notes: newNotes.trim() || null,
        })
      } else {
        await db.customers.update(customerId, { _dirty: 0 })
      }

      setNewName('')
      setNewPhone('')
      setNewCity('')
      setNewNotes('')
      setShowAddModal(false)
      await fetchCustomersData()
    } catch {
      setFormError('حدث خطأ غير متوقع، حاول مرة أخرى.')
    } finally {
      setSaving(false)
    }
  }

  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      (c.name || '').toLowerCase().includes(q) ||
      (c.phone && c.phone.includes(q)) ||
      (c.city && c.city.toLowerCase().includes(q))
    )
  })

  const filteredWalkIns = walkInOrders.filter((o) => {
    if (!walkInDateFilter) return true
    const orderDay = new Date(o.created_at).toISOString().split('T')[0]
    return orderDay === walkInDateFilter
  })

  if (loading) {
    return (
      <div
        className="flex items-center justify-center py-20 bg-[#101714] rounded-2xl border border-emerald-950/70"
        dir="rtl"
      >
        <div className="flex items-center gap-3 text-sm text-slate-400 font-medium">
          <Loader2 className="animate-spin text-amber-400" size={20} />
          جاري تحميل قائمة الزبناء...
        </div>
      </div>
    )
  }

  return (
    <div
      className="p-3 sm:p-4 lg:p-6 space-y-4 w-full max-w-full min-w-0"
      dir="rtl"
    >
      <div className="bg-[#101714] border border-emerald-950/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-white">
              الزبناء والمقاسات
            </h1>
            <p className="text-xs text-slate-400">
              {activeTab === 'named'
                ? `${filteredCustomers.length} زبون مسجل — اضغط لعرض الملف، سجل المقاسات، والديون`
                : `${filteredWalkIns.length} عملية لزبون عابر`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} />
            <span>زبون جديد</span>
          </button>

          <div className="flex items-center gap-1 bg-[#090D0B] p-1 rounded-xl border border-emerald-950/70">
            <button
              type="button"
              onClick={() => setActiveTab('named')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'named'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              الزبناء ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('walkin')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'walkin'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              زبون عابر
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'named' ? (
        <>
          <div className="relative w-full">
            <Search
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <input
              type="text"
              placeholder="ابحث بالاسم، رقم الواتساب، أو المدينة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-3 bg-[#101714] border border-emerald-950/70 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          {filteredCustomers.length === 0 ? (
            <div className="bg-[#101714] rounded-2xl border border-emerald-950/70 p-10 text-center text-slate-400 text-sm">
              لا يوجد أي زبون مسجل يطابق بحثك.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredCustomers.map((customer) => {
                const initial = (customer.name || 'ز').trim().charAt(0)
                return (
                  <Link
                    key={customer.id}
                    href={`/dashboard/customers/${customer.id}`}
                    className="group flex items-center justify-between gap-3 p-3.5 bg-[#101714] border border-emerald-950/70 hover:border-amber-500/50 rounded-2xl transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-slate-800 border border-emerald-900/60 text-amber-400 font-bold text-sm flex items-center justify-center shrink-0 group-hover:bg-amber-500/15 group-hover:border-amber-500/40 transition-colors">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-white text-sm truncate">
                          {customer.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                          {customer.phone && (
                            <span
                              dir="ltr"
                              className="flex items-center gap-1 font-mono"
                            >
                              <Phone
                                size={10}
                                className="text-emerald-400"
                              />
                              {customer.phone}
                            </span>
                          )}
                          {customer.city && (
                            <span className="flex items-center gap-0.5 text-amber-300/80">
                              <MapPin size={10} />
                              {customer.city}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <ChevronLeft
                      size={18}
                      className="text-slate-500 group-hover:text-amber-400 group-hover:-translate-x-0.5 transition-all shrink-0"
                    />
                  </Link>
                )
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="bg-[#101714] border border-emerald-950/70 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-bold">
              <Calendar size={15} className="text-amber-400" />
              <span>تصفية حسب التاريخ:</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={walkInDateFilter}
                onChange={(e) => setWalkInDateFilter(e.target.value)}
                className="px-3 py-1.5 bg-[#090D0B] border border-emerald-900/60 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
              />
              {walkInDateFilter && (
                <button
                  type="button"
                  onClick={() => setWalkInDateFilter('')}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs cursor-pointer"
                >
                  الكل
                </button>
              )}
            </div>
          </div>

          {filteredWalkIns.length === 0 ? (
            <div className="bg-[#101714] rounded-2xl border border-emerald-950/70 p-10 text-center text-slate-400 text-sm">
              لا توجد عمليات مسجلة لزبون عابر في هذا التاريخ.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredWalkIns.map((order) => {
                const dt = new Date(order.created_at)
                const dateStr = dt.toLocaleDateString('fr-FR')
                const timeStr = dt.toLocaleTimeString('en-GB', {
                  hour: '2-digit',
                  minute: '2-digit',
                })

                return (
                  <Link
                    key={order.id}
                    href={`/dashboard/customers/order-${order.id}`}
                    className="group flex items-center justify-between gap-3 p-3.5 bg-[#101714] border border-emerald-950/70 hover:border-amber-500/50 rounded-2xl transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                        <User size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">
                            زبون عابر
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            #
                            {String(order.order_number || '').padStart(
                              3,
                              '0'
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                          <span>{dateStr}</span>
                          <span className="flex items-center gap-1 text-amber-400 font-mono">
                            <Clock size={11} /> {timeStr}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronLeft
                      size={18}
                      className="text-slate-500 group-hover:text-amber-400 shrink-0"
                    />
                  </Link>
                )
              })}
            </div>
          )}
        </>
      )}

      {showAddModal && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          dir="rtl"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#090D0B] border border-amber-500/35 shadow-2xl p-5 text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-emerald-950/70 pb-3">
              <h3 className="text-base font-black text-white">
                إضافة زبون جديد
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleAddCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  الاسم الكامل *
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: فاطمة الزهراء بناني"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101714] border border-emerald-900/60 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  رقم الهاتف (واتساب)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="06XXXXXXXX"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101714] border border-emerald-900/60 text-sm text-white font-mono text-right focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  المدينة
                </label>
                <input
                  type="text"
                  placeholder="مثال: الدار البيضاء / فاس / مراكش"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101714] border border-emerald-900/60 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  ملاحظات
                </label>
                <textarea
                  rows={2}
                  placeholder="تفضيلات الزبون، نوع السفيفة المفضل..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101714] border border-emerald-900/60 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl font-black text-sm text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                <span>حفظ الزبون</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}