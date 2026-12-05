'use client'

import { useState } from 'react'
import { CreditCard, Crown, Sparkles, Check, MessageCircle, ShieldCheck } from 'lucide-react'

const ADMIN_WHATSAPP = '212681274081'

interface Subscription {
  id: string
  status: string
  plan_type: string | null
  start_date: string | null
  end_date: string | null
}

interface Props {
  shop: { id: string; name: string }
  subscription: Subscription | null
  paymentRequests?: any[]
}

const plans = [
  {
    key: 'monthly',
    title: 'الباقة الشهرية Pro',
    price: 50,
    period: 'شهر',
    badge: null,
    oldPrice: null,
    subtitle: 'مرونة كاملة، دفع شهري بلا التزام',
  },
  {
    key: 'yearly',
    title: 'الباقة السنوية Pro',
    price: 480,
    period: 'سنة',
    badge: 'تخفيض 20% 🔥',
    oldPrice: 600,
    subtitle: 'كتطلع بـ 40 د.م/شهر فقط (ربح 120 د.م)',
  },
] as const

const statusConfig: Record<string, { label: string; color: string }> = {
  trial: {
    label: '⏳ تجريبي (7 أيام)',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  free: {
    label: '🆓 الباقة المجانية (75%)',
    color: 'bg-slate-800 text-slate-300 border-emerald-900/60',
  },
  active: {
    label: '✅ باقة Pro نشطة',
    color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  expired: {
    label: '❌ منتهي',
    color: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  pending_approval: {
    label: '🔄 في انتظار التفعيل',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
}

const planLabels: Record<string, string> = {
  monthly: 'شهرية — 50 د.م',
  yearly: 'سنوية (تخفيض 20%) — 480 د.م',
  lifetime: 'مدى الحياة',
}

export default function SubscriptionClient({ shop, subscription }: Props) {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly')

  const currentStatus =
    statusConfig[subscription?.status || 'trial'] || statusConfig['trial']
  const activePlanObj = plans.find((p) => p.key === selectedPlan) || plans[1]

  const isAlreadyActive =
    subscription?.status === 'active' &&
    (!subscription?.end_date || new Date(subscription.end_date) > new Date())

  const handleContactWhatsApp = () => {
    const planText =
      selectedPlan === 'yearly'
        ? 'الباقة السنوية Pro (480 د.م - تخفيض 20%)'
        : 'الباقة الشهرية Pro (50 د.م)'

    const message = `السلام عليكم،\nبغيت نفعل باقة Pro في KhayatPro لمحلي "${shop.name}".\n\n📦 الباقة المختارة: ${planText}\n\n(غادي نصيفط ليك الجيمايل ديالي دابا باش تفعل ليا الحساب)`

    window.open(
      `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(message)}`,
      '_blank'
    )
  }

  return (
    <div
      dir="rtl"
      className="mx-auto w-full min-w-0 max-w-2xl space-y-5 px-0 pt-4 pb-8 sm:pt-2 text-slate-100"
    >
      <div className="min-w-0">
        <h2 className="text-lg sm:text-xl font-bold text-white leading-tight">
          الاشتراك والترقية لـ Pro 👑
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          افتح جميع المزايا الاحترافية لمحلك في KhayatPro
        </p>
      </div>

      {/* Current Status */}
      <div className="bg-[#090D0B]/90 rounded-2xl border border-amber-500/20 p-4 sm:p-5 shadow-lg shadow-cyan-950/20">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-slate-400 mb-1.5">حالة الاشتراك الحالية</p>
            <span
              className={`inline-block text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-full border ${currentStatus.color}`}
            >
              {currentStatus.label}
            </span>
          </div>
          <CreditCard size={32} className="text-amber-500/40 shrink-0" />
        </div>

        {subscription?.plan_type && (
          <div className="mt-4 pt-4 border-t border-emerald-950/70 grid grid-cols-2 gap-3 text-sm">
            <div className="min-w-0">
              <p className="text-slate-400 text-xs">الباقة</p>
              <p className="font-semibold text-white mt-0.5">
                {planLabels[subscription.plan_type] || subscription.plan_type}
              </p>
            </div>
            {subscription.end_date && (
              <div className="min-w-0">
                <p className="text-slate-400 text-xs">تاريخ الانتهاء</p>
                <p className="font-semibold text-amber-300 mt-0.5">
                  {new Date(subscription.end_date).toLocaleDateString('ar-MA')}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Already Active Pro */}
      {isAlreadyActive && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <Crown size={20} className="text-amber-400 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold text-amber-300 text-sm">باقة Pro مفعلة حالياً ✅</p>
            <p className="text-slate-300 text-xs mt-1">
              جميع المزايا الاحترافية مفتوحة ليك (واتساب، الطباعة باللوغو، كشف الحساب، التقارير والمخزون).
            </p>
          </div>
        </div>
      )}

      {/* Plan Selection + Contact Admin */}
      {!isAlreadyActive && (
        <div className="space-y-5">
          <div>
            <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-1.5">
              <Sparkles size={15} className="text-amber-400" />
              <span>اختر الباقة المناسبة</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {plans.map((plan) => {
                const isSelected = selectedPlan === plan.key
                return (
                  <button
                    key={plan.key}
                    type="button"
                    onClick={() => setSelectedPlan(plan.key)}
                    className={`relative text-right rounded-2xl border-2 p-4 transition-all ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/10 shadow-lg shadow-cyan-950/30'
                        : 'border-emerald-950/70 bg-[#090D0B]/80 hover:border-emerald-900/60'
                    }`}
                  >
                    {plan.badge && (
                      <span className="inline-block mb-2 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {plan.badge}
                      </span>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white">{plan.title}</span>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                          isSelected
                            ? 'bg-amber-500 border-amber-400 text-slate-950'
                            : 'border-slate-600'
                        }`}
                      >
                        {isSelected && <Check size={13} strokeWidth={3} />}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-2xl font-black tabular-nums text-amber-300">
                        {plan.price} <span className="text-xs font-semibold">د.م</span>
                      </span>
                      <span className="text-xs text-slate-400">/ {plan.period}</span>
                      {plan.oldPrice && (
                        <span className="text-xs text-slate-500 line-through mr-1">
                          {plan.oldPrice} د.م
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-slate-400 leading-snug">
                      {plan.subtitle}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="bg-[#090D0B]/80 border border-emerald-950/70 rounded-2xl p-4 flex items-start gap-3">
            <ShieldCheck size={20} className="text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300 leading-relaxed">
              للتفعيل الفوري، اضغط على الزر أسفله للتواصل معنا عبر واتساب، وصيفط لينا الجيمايل ديالك باش نفعلو ليك الباقة مباشرة بعد التأكد من الدفع.
            </p>
          </div>

          <button
            type="button"
            onClick={handleContactWhatsApp}
            className="w-full py-3.5 px-5 rounded-2xl font-bold text-sm sm:text-base text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 transition-all"
          >
            <MessageCircle size={20} />
            <span>
              تواصل معي عبر واتساب للتفعيل — {activePlanObj.price} د.م
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
