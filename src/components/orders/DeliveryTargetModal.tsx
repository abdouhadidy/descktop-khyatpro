'use client'

import { useState } from 'react'
import { X, User, Baby, Heart, Users } from 'lucide-react'

interface DeliveryTargetModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (target: string) => void
}

export default function DeliveryTargetModal({
  isOpen,
  onClose,
  onConfirm,
}: DeliveryTargetModalProps) {
  const [selected, setSelected] = useState('الزبون نفسه')
  const [customPerson, setCustomPerson] = useState('')

  if (!isOpen) return null

  const options = [
    { key: 'الزبون نفسه', label: 'الزبون نفسه', icon: <User size={18} className="text-blue-600" /> },
    { key: 'ابن الزبون', label: 'ابن الزبون (الولد/البنت)', icon: <Baby size={18} className="text-amber-500" /> },
    { key: 'زوجة الزبون', label: 'زوجة الزبون / الزوج', icon: <Heart size={18} className="text-pink-500" /> },
    { key: 'other', label: 'شخص آخر / قريب', icon: <Users size={18} className="text-purple-500" /> },
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (selected === 'other') {
      onConfirm(customPerson.trim() || 'شخص آخر')
    } else {
      onConfirm(selected)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full border border-gray-100 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150" dir="rtl">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between bg-gray-50">
          <h3 className="font-bold text-gray-800 text-sm sm:text-base">👤 توثيق عملية التسليم</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded-lg">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-gray-500">من فضلك اختر الشخص الذي تسلم الملابس والسلعة الآن لتوثيقها في النظام:</p>
          
          <div className="space-y-2">
            {options.map((opt) => (
              <label
                key={opt.key}
                onClick={() => setSelected(opt.key)}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                  selected === opt.key
                    ? 'border-green-500 bg-green-50/50 text-green-900 font-semibold shadow-sm'
                    : 'border-gray-100 bg-white hover:bg-gray-50 text-gray-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white rounded-lg shadow-sm border border-gray-50">
                    {opt.icon}
                  </div>
                  <span className="text-sm">{opt.label}</span>
                </div>
                <input
                  type="radio"
                  name="delivery_target"
                  checked={selected === opt.key}
                  onChange={() => setSelected(opt.key)}
                  className="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500"
                />
              </label>
            ))}
          </div>

          {selected === 'other' && (
            <div className="animate-in slide-in-from-top-2 duration-150">
              <input
                type="text"
                required
                value={customPerson}
                onChange={(e) => setCustomPerson(e.target.value)}
                placeholder="مثال: أخ الزبون، السائق، الجار..."
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500 text-right bg-white text-gray-900"
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-bold py-2.5 rounded-xl transition-all shadow-sm"
            >
              تأكيد وتسليم ✅
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}