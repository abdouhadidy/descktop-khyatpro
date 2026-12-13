'use client'

import React, { useEffect, useState } from 'react'
import { X, CreditCard, Plus, Loader2, CheckCircle2, Calendar } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { PAYMENT_METHODS, getPaymentStatusLabel } from '@/lib/tailoring'
import { OrderPaymentRow } from '@/lib/types/database'
import {
  db,
  addPaymentAndUpdateOrderOffline,
  isBrowserOnline,
} from '@/lib/db'

interface OrderPaymentsModalProps {
  isOpen: boolean
  onClose: () => void
  order: {
    id: string
    shop_id?: string
    order_number?: number
    customer_name: string
    total_amount: number
    amount_paid: number
    remaining_amount: number
  }
  onPaymentAdded: () => void
}

export default function OrderPaymentsModal({
  isOpen,
  onClose,
  order,
  onPaymentAdded,
}: OrderPaymentsModalProps) {
  const supabase = createClient()
  const [payments, setPayments] = useState<OrderPaymentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<'cash' | 'bank_transfer' | 'cash_plus' | 'wafacash'>('cash')
  const [note, setNote] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const fetchPayments = async () => {
    setLoading(true)
    try {
      if (isBrowserOnline()) {
        const { data, error } = await supabase
          .from('order_payments')
          .select('*')
          .eq('order_id', order.id)
          .order('paid_at', { ascending: false })

        if (!error && data) {
          setPayments(data as OrderPaymentRow[])
          setLoading(false)
          return
        }
      }

      const localPays = await db.payments
        .where('order_id')
        .equals(order.id)
        .reverse()
        .sortBy('created_at')

      const mapped: OrderPaymentRow[] = localPays.map((p) => ({
        id: p.id,
        shop_id: p.shop_id,
        order_id: p.order_id,
        amount: p.amount,
        payment_method: (p.method as any) || 'cash',
        note: p.notes || null,
        paid_at: p.created_at,
        created_at: p.created_at,
      }))
      setPayments(mapped)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen && order.id) {
      fetchPayments()
      setAmount(order.remaining_amount > 0 ? String(order.remaining_amount) : '')
      setErrorMsg('')
    }
  }, [isOpen, order.id])

  if (!isOpen) return null

  const paymentStatus = getPaymentStatusLabel(
    Number(order.total_amount),
    Number(order.amount_paid)
  )

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMsg('المرجو إدخال مبلغ صحيح أكبر من 0 درهم.')
      return
    }
    if (numAmount > Number(order.remaining_amount) + 0.01) {
      setErrorMsg(
        `المبلغ المدخل (${numAmount} د.م) أكبر من الباقي المستحق (${Number(
          order.remaining_amount
        ).toFixed(2)} د.م).`
      )
      return
    }

    setSubmitting(true)
    try {
      let shopId = order.shop_id
      if (!shopId && isBrowserOnline()) {
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser()
          if (user) {
            const { data: s } = await supabase
              .from('shops')
              .select('id')
              .eq('owner_id', user.id)
              .single()
            shopId = s?.id
          }
        } catch (_) {}
      }

      const resolvedShopId = shopId || 'offline-shop'

      if (!isBrowserOnline()) {
        await addPaymentAndUpdateOrderOffline({
          shop_id: resolvedShopId,
          order_id: order.id,
          amount: numAmount,
          method,
          notes: note.trim() || null,
        })
        setNote('')
        await fetchPayments()
        onPaymentAdded()
        onClose()
        return
      }

      const { error } = await supabase.from('order_payments').insert({
        shop_id: resolvedShopId,
        order_id: order.id,
        amount: numAmount,
        payment_method: method,
        note: note.trim() || null,
      })

      if (error) {
        await addPaymentAndUpdateOrderOffline({
          shop_id: resolvedShopId,
          order_id: order.id,
          amount: numAmount,
          method,
          notes: note.trim() || null,
        })
        setNote('')
        await fetchPayments()
        onPaymentAdded()
        onClose()
        return
      }

      setNote('')
      await fetchPayments()
      onPaymentAdded()
      onClose()
    } catch {
      setErrorMsg('حدث خطأ غير متوقع، حاول مرة أخرى.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      dir="rtl"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#090D0B] border border-emerald-900/70 shadow-2xl p-5 text-slate-100 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-emerald-950/70 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <CreditCard size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                سجل الدفعات — طلبية #{String(order.order_number || '').padStart(3, '0')}
              </h3>
              <p className="text-[11px] text-slate-400">{order.customer_name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#101714] border border-emerald-950/70 p-2.5">
            <p className="text-[10px] text-slate-400">المجموع</p>
            <p className="text-sm font-black text-white font-mono">
              {Number(order.total_amount).toFixed(2)} <span className="text-[10px]">د.م</span>
            </p>
          </div>
          <div className="rounded-xl bg-[#101714] border border-emerald-950/70 p-2.5">
            <p className="text-[10px] text-slate-400">المدفوع</p>
            <p className="text-sm font-black text-emerald-400 font-mono">
              {Number(order.amount_paid).toFixed(2)} <span className="text-[10px]">د.م</span>
            </p>
          </div>
          <div className="rounded-xl bg-[#101714] border border-emerald-950/70 p-2.5">
            <p className="text-[10px] text-slate-400">الباقي</p>
            <p className="text-sm font-black text-amber-400 font-mono">
              {Number(order.remaining_amount).toFixed(2)} <span className="text-[10px]">د.م</span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#101714] border border-emerald-950/70 text-xs">
          <span className="text-slate-400">حالة الدفع:</span>
          <span className={`px-2.5 py-0.5 rounded-full border font-bold ${paymentStatus.color}`}>
            {paymentStatus.label}
          </span>
        </div>

        {Number(order.remaining_amount) > 0 && (
          <form
            onSubmit={handleAddPayment}
            className="rounded-2xl bg-[#101714] border border-amber-500/25 p-3.5 space-y-3"
          >
            <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <Plus size={14} />
              <span>تسجيل دفعة جديدة</span>
            </h4>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">المبلغ (د.م / MAD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#090D0B] border border-emerald-900/60 text-sm text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">طريقة الأداء</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[#090D0B] border border-emerald-900/60 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">ملاحظة (اختياري)</label>
              <input
                type="text"
                placeholder="مثال: تسبيق ثاني عند التجربة"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#090D0B] border border-emerald-900/60 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl font-black text-xs text-slate-950 bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
              <span>حفظ الدفعة</span>
            </button>
          </form>
        )}

        <div className="space-y-2">
          <h4 className="text-xs font-bold text-slate-300">الدفعات المسجلة</h4>
          {loading ? (
            <div className="py-6 flex justify-center">
              <Loader2 size={18} className="animate-spin text-amber-400" />
            </div>
          ) : payments.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4 bg-[#101714] rounded-xl border border-emerald-950/70">
              لا توجد دفعات مسجلة بعد.
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {payments.map((p) => {
                const methodLabel =
                  PAYMENT_METHODS.find((m) => m.key === p.payment_method)?.label || p.payment_method
                const dt = new Date(p.paid_at).toLocaleDateString('fr-FR', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                })
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#101714] border border-emerald-950/70 text-xs"
                  >
                    <div>
                      <div className="font-bold text-emerald-400 font-mono">
                        +{Number(p.amount).toFixed(2)} د.م
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {methodLabel} {p.note ? `— ${p.note}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                      <Calendar size={11} />
                      <span>{dt}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}