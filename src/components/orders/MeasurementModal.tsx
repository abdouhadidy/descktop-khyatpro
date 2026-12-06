'use client'

import React from 'react'
import { X, Ruler, RotateCcw, Sparkles, Check } from 'lucide-react'
import {
  GarmentType,
  GARMENT_TYPES,
  MEASUREMENT_FIELDS_BY_GARMENT,
} from '@/lib/tailoring'

interface MeasurementModalProps {
  isOpen: boolean
  onClose: () => void
  garmentType: GarmentType
  onGarmentTypeChange: (type: GarmentType) => void
  measurements: Record<string, string>
  onMeasurementsChange: (next: Record<string, string>) => void
  measurementNotes?: string
  onMeasurementNotesChange?: (notes: string) => void
  recalledDate?: string | null
  onCopyLatest?: () => void
  hasLatestToCopy?: boolean
}

export default function MeasurementModal({
  isOpen,
  onClose,
  garmentType,
  onGarmentTypeChange,
  measurements,
  onMeasurementsChange,
  measurementNotes = '',
  onMeasurementNotesChange,
  recalledDate,
  onCopyLatest,
  hasLatestToCopy,
}: MeasurementModalProps) {
  if (!isOpen) return null

  const fields = MEASUREMENT_FIELDS_BY_GARMENT[garmentType] || MEASUREMENT_FIELDS_BY_GARMENT.djellaba_caftan

  const groupedFields = fields.reduce<Record<string, typeof fields>>((acc, field) => {
    const groupKey = field.group || 'المقاسات الأساسية (بالسنتيمتر cm)'
    if (!acc[groupKey]) acc[groupKey] = []
    acc[groupKey].push(field)
    return acc
  }, {})

  const handleFieldChange = (key: string, value: string) => {
    onMeasurementsChange({
      ...measurements,
      [key]: value,
    })
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      dir="rtl"
    >
      <div className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#090D0B] border border-amber-500/35 shadow-2xl p-5 text-slate-100 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-emerald-950/70 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Ruler size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-white">ورقة المقاسات المغربية</h3>
              <p className="text-[11px] text-slate-400">
                اختر نوع اللباس — كل قياس جديد يُحفظ بتاريخه دون حذف القديم
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {GARMENT_TYPES.map((g) => {
            const active = garmentType === g.key
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => onGarmentTypeChange(g.key)}
                className={`px-2.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                    : 'bg-[#101714] text-slate-300 border-emerald-950/70 hover:border-amber-500/40'
                }`}
              >
                <span>{g.emoji}</span>
                <span className="truncate">{g.label}</span>
              </button>
            )
          })}
        </div>

        {(recalledDate || hasLatestToCopy) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-300">
              <Sparkles size={14} />
              <span>
                {recalledDate
                  ? `تم استرجاع آخر قياس مسجل (${recalledDate})`
                  : 'تتوفر مقاسات سابقة لهذا الزبون'}
              </span>
            </div>
            {onCopyLatest && hasLatestToCopy && (
              <button
                type="button"
                onClick={onCopyLatest}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>نسخ آخر مقاسات</span>
              </button>
            )}
          </div>
        )}

        <div className="space-y-4">
          {Object.entries(groupedFields).map(([groupTitle, groupFields]) => (
            <div
              key={groupTitle}
              className="rounded-2xl bg-[#101714] border border-emerald-950/70 p-3.5 space-y-3"
            >
              <h4 className="text-xs font-bold text-amber-400">{groupTitle}</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {groupFields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <label className="block text-[11px] font-medium text-slate-300">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder={field.placeholder || 'cm'}
                      value={measurements[field.key] || ''}
                      onChange={(e) => handleFieldChange(field.key, e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#090D0B] border border-emerald-900/60 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono text-center"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {onMeasurementNotesChange && (
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">
              ملاحظات حول المقاس / الفصالة
            </label>
            <textarea
              rows={2}
              placeholder="مثال: أكتاف منسدلة قليلاً أو فتحات جانبية طويلة..."
              value={measurementNotes}
              onChange={(e) => onMeasurementNotesChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#101714] border border-emerald-950/70 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-emerald-950/70">
          <button
            type="button"
            onClick={() => onMeasurementsChange({})}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 bg-slate-800/70 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            مسح الحقول
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Check size={15} />
            <span>تأكيد المقاسات</span>
          </button>
        </div>
      </div>
    </div>
  )
}