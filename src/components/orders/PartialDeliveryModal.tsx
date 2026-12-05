'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, CheckCircle2, Circle } from 'lucide-react'

interface OrderItem {
  id: string
  service_name: string
  quantity: number
  price: number
  is_delivered?: boolean
}

interface PartialDeliveryModalProps {
  isOpen: boolean
  onClose: () => void
  orderItems: OrderItem[]
  onConfirm: (selectedItemIds: string[], deliveredTo: string) => void
}

export default function PartialDeliveryModal({
  isOpen,
  onClose,
  orderItems,
  onConfirm,
}: PartialDeliveryModalProps) {
  const availableItems = orderItems.filter((item) => !item.is_delivered)

  const [mounted, setMounted] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>(
    availableItems.map((i) => i.id)
  )
  const [deliveredTo, setDeliveredTo] = useState('الزبون نفسه')
  const [customPerson, setCustomPerson] = useState('')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (isOpen) {
      setSelectedIds(orderItems.filter((item) => !item.is_delivered).map((i) => i.id))
    }
  }, [isOpen, orderItems])

  if (!isOpen || !mounted) return null

  const toggleItem = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id))
    } else {
      setSelectedIds([...selectedIds, id])
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedIds.length === 0) {
      alert('من فضلك اختر قطعة واحدة على الأقل لتسليمها!')
      return
    }
    const finalPerson =
      deliveredTo === 'other' ? customPerson.trim() || 'شخص آخر' : deliveredTo
    onConfirm(selectedIds, finalPerson)
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4"
      dir="rtl"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 bg-[#101714] rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col border border-emerald-950/70 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-emerald-950/70 flex items-center justify-between bg-[#101714] shrink-0">
          <div>
            <h3 className="font-bold text-white text-base">
              🧺 تحديد القطع المستلمة
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              اختر القطع التي سيأخذها الزبون الآن:
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* قطع الملابس المتاحة */}
          <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
            {availableItems.map((item) => {
              const isChecked = selectedIds.includes(item.id)
              return (
                <div
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                    isChecked
                      ? 'border-amber-500/70 bg-amber-500/10'
                      : 'border-emerald-950/70 bg-[#101714]/70 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {isChecked ? (
                      <CheckCircle2 size={18} className="text-amber-400 shrink-0" />
                    ) : (
                      <Circle size={18} className="text-slate-600 shrink-0" />
                    )}
                    <span
                      className={`text-sm ${
                        isChecked ? 'font-semibold text-white' : 'text-slate-300'
                      }`}
                    >
                      {item.service_name} × {item.quantity}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-400">
                    {item.price} د.م
                  </span>
                </div>
              )
            })}
          </div>

          <hr className="border-emerald-950/70" />

          {/* التتبع (من المستلم) */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">
              👤 من تسلّم هذه القطع؟
            </label>
            <select
              value={deliveredTo}
              onChange={(e) => setDeliveredTo(e.target.value)}
              className="w-full border border-emerald-900/60 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-amber-500 bg-[#101714] text-white"
            >
              <option value="الزبون نفسه">الزبون نفسه</option>
              <option value="ابن الزبون">ابن الزبون</option>
              <option value="زوجة الزبون">زوجة الزبون</option>
              <option value="other">شخص آخر / قريب</option>
            </select>

            {deliveredTo === 'other' && (
              <input
                type="text"
                required
                value={customPerson}
                onChange={(e) => setCustomPerson(e.target.value)}
                placeholder="صلة القرابة أو الاسم..."
                className="w-full border border-emerald-900/60 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-amber-500 bg-[#101714] text-white placeholder-slate-500 mt-1"
              />
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              تأكيد خروج القطع 🚀
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 border border-emerald-900/60 bg-slate-800 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-700 cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}
