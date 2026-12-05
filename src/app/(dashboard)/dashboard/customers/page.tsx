'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Users, Search, ChevronLeft, Clock, Calendar, Loader2, User } from 'lucide-react'

export default function CustomersPage() {
  const supabase = createClient()
  const [customers, setCustomers] = useState<any[]>([])
  const [walkInOrders, setWalkInOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'named' | 'walkin'>('named')
  const [walkInDateFilter, setWalkInDateFilter] = useState('')

  useEffect(() => {
    const fetchCustomersData = async () => {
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

        if (!shopData) return

        // 1. جلب الزبناء المسجلين فقط (استبعاد زبون عابر)
        const { data: customersData, error } = await supabase
          .from('customer_summary_view')
          .select('customer_name, customer_phone')
          .eq('shop_id', shopData.id)
          .order('customer_name', { ascending: true })

        if (!error && customersData) {
          const namedOnly = customersData.filter(
            (c) =>
              c.customer_name &&
              c.customer_name.trim() !== '' &&
              c.customer_name.trim() !== 'زبون عابر'
          )
          setCustomers(namedOnly)
        }

        // 2. جلب هيستوريك زبون عابر مرتب بالتاريخ والساعة
        const { data: walkIns } = await supabase
          .from('orders')
          .select('id, order_number, customer_name, total_amount, created_at')
          .eq('shop_id', shopData.id)
          .eq('customer_name', 'زبون عابر')
          .order('created_at', { ascending: false })
          .limit(100)

        if (walkIns) {
          setWalkInOrders(walkIns)
        }
      } catch (err) {
        console.error('Error fetching customers:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchCustomersData()
  }, [supabase])

  const filteredCustomers = customers.filter(
    (c) =>
      c.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.customer_phone?.includes(searchQuery)
  )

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
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 w-full max-w-full min-w-0" dir="rtl">
      {/* Header + Tabs */}
      <div className="bg-[#101714] border border-emerald-950/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-white">الزبناء</h1>
            <p className="text-xs text-slate-400">
              {activeTab === 'named'
                ? `${filteredCustomers.length} زبون مسجل — اضغط على الاسم لعرض كشف الحساب`
                : `${filteredWalkIns.length} عملية لزبون عابر`}
            </p>
          </div>
        </div>

        {/* التبديل بين الزبناء وسجل زبون عابر */}
        <div className="flex items-center gap-2 bg-[#101714] p-1 rounded-xl border border-emerald-950/70">
          <button
            type="button"
            onClick={() => setActiveTab('named')}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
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
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'walkin'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            سجل زبون عابر
          </button>
        </div>
      </div>

      {activeTab === 'named' ? (
        <>
          {/* شريط البحث بالاسم فقط */}
          <div className="relative w-full">
            <Search
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <input
              type="text"
              placeholder="ابحث باسم الزبون..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-3 bg-[#101714] border border-emerald-950/70 rounded-2xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          {/* قائمة الأسماء فقط */}
          {filteredCustomers.length === 0 ? (
            <div className="bg-[#101714] rounded-2xl border border-emerald-950/70 p-10 text-center text-slate-400 text-sm">
              لا يوجد أي زبون مسجل يطابق بحثك.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredCustomers.map((customer, index) => {
                const targetId = encodeURIComponent(
                  customer.customer_phone || customer.customer_name || String(index)
                )
                const initial = (customer.customer_name || 'ز').trim().charAt(0)

                return (
                  <Link
                    key={`${customer.customer_name}-${customer.customer_phone || index}`}
                    href={`/dashboard/customers/${targetId}`}
                    className="group flex items-center justify-between gap-3 p-3.5 bg-[#101714] hover:bg-[#101714] border border-emerald-950/70 hover:border-amber-500/50 rounded-2xl transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-slate-800 border border-emerald-900/60 text-amber-400 font-bold text-sm flex items-center justify-center shrink-0 group-hover:bg-amber-500/15 group-hover:border-amber-500/40 transition-colors">
                        {initial}
                      </div>
                      <span className="font-bold text-white text-sm truncate">
                        {customer.customer_name}
                      </span>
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
          {/* فلتر التاريخ لزبون عابر */}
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
                className="px-3 py-1.5 bg-[#101714] border border-emerald-900/60 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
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

          {/* قائمة هيستوريك زبون عابر بالتاريخ والساعة */}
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
                    className="group flex items-center justify-between gap-3 p-3.5 bg-[#101714] hover:bg-[#101714] border border-emerald-950/70 hover:border-amber-500/50 rounded-2xl transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                        <User size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">زبون عابر</span>
                          <span className="text-[11px] font-mono text-slate-400">
                            #{String(order.order_number || '').padStart(3, '0')}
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
    </div>
  )
}
