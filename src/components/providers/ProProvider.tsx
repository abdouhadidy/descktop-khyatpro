'use client'

import React, { createContext, useContext, useState } from 'react'
import Link from 'next/link'
import { Gem, X, Sparkles, MessageCircle, ArrowLeft, CheckCircle2 } from 'lucide-react'

const ADMIN_WHATSAPP = '212681274081'

interface ProContextType {
  isPro: boolean
  status: string
  daysLeft: number | null
  openUpgradeModal: (featureName?: string) => void
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
}

const ProContext = createContext<ProContextType>({
  isPro: false,
  status: 'free',
  daysLeft: null,
  openUpgradeModal: () => {},
  sidebarOpen: false,
  setSidebarOpen: () => {},
})

export function usePro() {
  return useContext(ProContext)
}

export function ProBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-amber-400/20 to-yellow-500/20 text-amber-300 border border-amber-400/40 shadow-sm shadow-amber-950/30 shrink-0 ${className}`}
    >
      <Gem size={11} className="text-amber-400 fill-amber-400/25" />
      <span>PRO</span>
    </span>
  )
}

export function ProProvider({
  isPro,
  status,
  daysLeft,
  shopName,
  children,
}: {
  isPro: boolean
  status: string
  daysLeft: number | null
  shopName?: string
  children: React.ReactNode
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [lockedFeature, setLockedFeature] = useState<string>('هذه الميزة الاحترافية')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const openUpgradeModal = (featureName?: string) => {
    setLockedFeature(featureName || 'هذه الميزة الاحترافية')
    setModalOpen(true)
  }

  const handleQuickWhatsApp = () => {
    const msg = `السلام عليكم،\nبغيت نفعل باقة Pro في KhayatPro لمحلي "${shopName || 'محلي'}" باش نفتح ميزة: ${lockedFeature}.`
    window.open(
      `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(msg)}`,
      '_blank'
    )
  }

  return (
    <ProContext.Provider
      value={{
        isPro,
        status,
        daysLeft,
        openUpgradeModal,
        sidebarOpen,
        setSidebarOpen,
      }}
    >
      {children}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          dir="rtl"
        >
          <div className="relative w-full max-w-md rounded-3xl bg-[#090D0B] border border-amber-400/35 shadow-2xl shadow-amber-950/30 p-6 text-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute left-4 top-4 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="إغلاق"
            >
              <X size={18} />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400/20 to-yellow-500/10 border border-amber-400/40 flex items-center justify-center mb-4 shadow-lg shadow-amber-950/40">
                <Gem size={28} className="text-amber-400" />
              </div>

              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 mb-2">
                <Sparkles size={12} />
                <span>ميزة خاصة بباقة Pro</span>
              </span>

              <h3 className="text-lg font-black text-white">
                افتح "{lockedFeature}"
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                سالات المدة التجريبية المجانية (7 أيام). فعل باقة Pro باش ترجع تخدم بهاد الميزة وجميع أدوات الأرباح الاحترافية.
              </p>
            </div>

            <div className="mt-5 rounded-2xl bg-[#101714]/80 border border-emerald-950/70 p-3.5 space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>إشعارات الواتساب السريعة + مستودع السلعة المنسية</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>تيكي حراري باللوغو واسم محلك (58mm / 80mm)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>كشف الحساب الكامل، التسليم الجزئي، والمخزون</span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs">
              <span className="text-slate-300 font-medium">ابتداءً من</span>
              <span className="font-black text-amber-300 text-sm">
                50 د.م / شهر{' '}
                <span className="text-[11px] text-emerald-300 font-semibold">
                  (أو 480 د.م/عام)
                </span>
              </span>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                href="/dashboard/subscription"
                onClick={() => setModalOpen(false)}
                className="w-full py-3 rounded-2xl font-bold text-sm text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <span>الترقية إلى باقة Pro</span>
                <ArrowLeft size={16} />
              </Link>

              <button
                type="button"
                onClick={handleQuickWhatsApp}
                className="w-full py-2.5 rounded-2xl font-bold text-xs text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center gap-2 transition-all"
              >
                <MessageCircle size={15} />
                <span>تواصل سريع عبر واتساب</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </ProContext.Provider>
  )
}
