'use client'

import React, { useState } from 'react'
import { ScanBarcode, Search, X, CheckCircle2, Loader2, PackageCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useBarcodeScanner } from '@/hooks/useBarcodeScanner'

export default function BarcodeOrderLookup({
  shopId,
}: {
  shopId?: string
}) {
  const supabase = createClient()
  const [codeInput, setCodeInput] = useState('')
  const [searching, setSearching] = useState(false)
  const [foundOrder, setFoundOrder] = useState<any>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  const lookupOrderByCode = async (rawCode: string) => {
    const cleaned = rawCode.trim().replace(/^\*|\*$/g, '')
    if (!cleaned || !shopId) return

    setSearching(true)
    setErrorMsg(null)

    try {
      const numericNum = parseInt(cleaned, 10)
      let orderData: any = null

      if (!isNaN(numericNum)) {
        const { data } = await supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('shop_id', shopId)
          .eq('order_number', numericNum)
          .maybeSingle()
        orderData = data
      }

      if (!orderData) {
        const { data: recentOrders } = await supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('shop_id', shopId)
          .order('created_at', { ascending: false })
          .limit(100)

        orderData = (recentOrders || []).find(
          (o: any) => o.id.slice(-6).toUpperCase() === cleaned.toUpperCase()
        )
      }

      if (orderData) {
        setFoundOrder(orderData)
        setCodeInput('')
      } else {
        setErrorMsg(`لم يتم العثور على فاتورة بالكود "${cleaned}"`)
      }
    } catch {
      setErrorMsg('حدث خطأ أثناء البحث عن الفاتورة')
    } finally {
      setSearching(false)
    }
  }

  // تفعيل قارئ الباركود التلقائي في أي مكان داخل شاشة الكاشيغ
  useBarcodeScanner(
    (scannedCode) => {
      lookupOrderByCode(scannedCode)
    },
    { enabled: Boolean(shopId), minLength: 1, maxDelayMs: 60 }
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    lookupOrderByCode(codeInput)
  }

  const handleMarkDelivered = async () => {
    if (!foundOrder) return
    setUpdating(true)

    await supabase
      .from('orders')
      .update({
        status: 'delivered',
        amount_paid: foundOrder.total_amount,
        remaining_amount: 0,
      })
      .eq('id', foundOrder.id)

    setFoundOrder({
      ...foundOrder,
      status: 'delivered',
      amount_paid: foundOrder.total_amount,
      remaining_amount: 0,
    })
    setUpdating(false)
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 w-full max-w-md bg-[#090D0B] border border-amber-500/30 rounded-xl px-3 py-1.5 shadow-sm"
        dir="rtl"
      >
        <ScanBarcode size={18} className="text-amber-400 shrink-0" />
        <input
          type="text"
          value={codeInput}
          onChange={(e) => {
            setCodeInput(e.target.value)
            setErrorMsg(null)
          }}
          placeholder="امسح الباركود أو اكتب رقم الفاتورة..."
          className="flex-1 bg-transparent text-xs sm:text-sm text-white placeholder-slate-400 outline-none"
        />
        <button
          type="submit"
          disabled={searching}
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors shrink-0"
        >
          {searching ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Search size={14} />
          )}
          <span>بحث</span>
        </button>
      </form>

      {errorMsg && (
        <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 rounded-xl mt-1">
          ⚠️ {errorMsg}
        </div>
      )}

      {foundOrder && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          dir="rtl"
        >
          <div className="bg-[#090D0B] border border-amber-500/35 rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4 text-slate-100">
            <div className="flex items-center justify-between border-b border-emerald-950/70 pb-3">
              <div className="flex items-center gap-2">
                <ScanBarcode size={18} className="text-amber-400" />
                <h4 className="font-bold text-sm text-white">
                  فاتورة رقم{' '}
                  <span className="text-amber-300 font-mono">
                    #{String(foundOrder.order_number || foundOrder.id.slice(-6)).padStart(6, '0')}
                  </span>
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setFoundOrder(null)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-[#101714]/70 border border-emerald-950/70 rounded-xl p-3 text-xs space-y-1">
              <p className="font-bold text-white">الزبون: {foundOrder.customer_name}</p>
              {foundOrder.customer_phone && (
                <p className="text-slate-400 dir-ltr w-fit">{foundOrder.customer_phone}</p>
              )}
              <p className="text-amber-300 font-semibold">
                الحالة:{' '}
                {foundOrder.status === 'delivered'
                  ? 'تم التسليم ✅'
                  : foundOrder.status === 'ready'
                  ? 'جاهز للتسليم ✨'
                  : 'في الخياطة ✂️'}
              </p>
            </div>

            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {(foundOrder.order_items || []).map((item: any) => (
                <div
                  key={item.id}
                  className="flex justify-between text-xs bg-[#101714]/50 px-3 py-2 rounded-lg border border-emerald-950/70"
                >
                  <span>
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
                  {Number(foundOrder.total_amount).toFixed(2)} د.م
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">الباقي المستحق:</span>
                <span className="font-mono font-bold text-rose-400">
                  {Number(foundOrder.remaining_amount).toFixed(2)} د.م
                </span>
              </div>
            </div>

            {foundOrder.status !== 'delivered' ? (
              <button
                type="button"
                onClick={handleMarkDelivered}
                disabled={updating}
                className="w-full py-3 rounded-xl font-bold text-xs sm:text-sm text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 flex items-center justify-center gap-2 transition-all"
              >
                {updating ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <PackageCheck size={16} />
                )}
                <span>تأكيد التسليم وتخليص الباقي ✅</span>
              </button>
            ) : (
              <div className="text-center text-xs font-bold text-emerald-400 flex items-center justify-center gap-1.5 py-2">
                <CheckCircle2 size={16} />
                <span>تم تسليم هذه الفاتورة بالكامل</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
