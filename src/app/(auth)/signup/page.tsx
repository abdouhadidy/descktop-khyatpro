'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Eye,
  EyeOff,
  Store,
  Loader2,
  Mail,
  MessageCircle,
  Scissors,
  Ruler,
  CheckCircle2,
  CreditCard,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'

interface SignUpForm {
  ownerName: string
  shopName: string
  phone: string
  email: string
  password: string
  confirmPassword: string
}

const showcaseFeatures = [
  { icon: Ruler, title: 'القياسات المغربية', desc: 'حفظ قياس كل زبون بدقة' },
  { icon: Scissors, title: 'تتبع الفصالة والخياطة', desc: 'من القص حتى البروفة' },
  { icon: CreditCard, title: 'التسبيق والكريدي', desc: 'حساب الباقي أوتوماتيكياً' },
  { icon: MessageCircle, title: 'تيكي + إشعار واتساب', desc: 'إبلاغ الزبون فور الجاهزية' },
]

const atelierMeasurements = [
  { label: 'الطول', value: '142 cm' },
  { label: 'الكتاف', value: '44 cm' },
  { label: 'الكمام', value: '61 cm' },
  { label: 'الصدر', value: '108 cm' },
]

const atelierStages = [
  { step: 'القياس', done: true },
  { step: 'الفصالة', done: true },
  { step: 'السفيفة والطرز', done: true },
  { step: 'البروفة', active: true },
]

export default function SignUpPage() {
  const [form, setForm] = useState<SignUpForm>({
    ownerName: '',
    shopName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    if (form.password !== form.confirmPassword) {
      setError('كلمتا المرور غير متطابقتين')
      setLoading(false)
      return
    }

    if (form.password.length < 8) {
      setError('يجب أن تكون كلمة المرور 8 أحرف على الأقل')
      setLoading(false)
      return
    }

    if (!/^(06|07)\d{8}$/.test(form.phone.replace(/\s/g, ''))) {
      setError('رقم الهاتف يجب أن يبدأ بـ 06 أو 07 ويتكون من 10 أرقام')
      setLoading(false)
      return
    }

    try {
      const supabase = createClient()

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.ownerName,
            phone: form.phone,
            shop_name: form.shopName,
          },
        },
      })

      if (authError) throw new Error(
        authError.message.includes('already registered')
          ? 'هذا البريد الإلكتروني مسجل مسبقاً'
          : authError.message
      )

      if (!authData.user) throw new Error('فشل في إنشاء الحساب')

      setSuccess(true)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 min-h-screen flex flex-col lg:flex-row bg-gradient-to-br from-[#08110d] via-[#14261d] to-[#d97706] overflow-y-auto"
      dir="rtl"
    >
      {/* خلفية زخرفية موحدة للصفحة كاملة */}
      <div
        className="fixed inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(251,191,36,0.5) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.45, 0.25] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="fixed -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/25 blur-3xl pointer-events-none"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        className="fixed -bottom-24 -left-24 w-80 h-80 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none"
      />

      {/* 📱 هيدر الموبايل */}
      <div className="lg:hidden w-full relative px-4 pt-6 pb-8 overflow-hidden">
        <div className="relative z-10 max-w-md mx-auto space-y-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl backdrop-blur-md border border-white/15">
              <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-400 to-emerald-600 text-white font-black flex items-center justify-center text-xs shadow">
                خ
              </span>
              <span className="text-white font-extrabold text-xs tracking-wider">KhayatPro</span>
            </div>

            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-amber-200 bg-amber-500/15 border border-amber-400/25 px-2.5 py-1 rounded-full backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              7 أيام تجربة مجانية 🇲🇦
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-center space-y-1"
          >
            <h1 className="text-2xl font-black text-white leading-snug">
              ابدأ إدارة محلك{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300">
                باحترافية وذكاء
              </span>
            </h1>
            <p className="text-amber-100/80 text-[11px] font-medium">
              قياسات مضبوطة • فواتير واتساب فورية • تتبع التسبيق والكريدي
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-[#101714]/80 backdrop-blur-xl border border-amber-400/25 rounded-2xl p-3 shadow-2xl space-y-2.5"
          >
            <div className="flex items-center justify-between text-[10px]">
              <div className="flex items-center gap-1.5 text-amber-100 font-bold">
                <Scissors size={13} className="text-amber-300" />
                <span>جلابة مليفة بالراندة #0284</span>
              </div>
              <span className="text-emerald-300 font-black bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-400/25">
                جاهزة للبروفة ✨
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {atelierMeasurements.map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg bg-[#090D0B]/70 border border-white/10 px-1.5 py-1.5 text-center"
                >
                  <p className="text-[9px] text-amber-200/70">{m.label}</p>
                  <p className="text-[11px] font-black text-white" dir="ltr">{m.value}</p>
                </div>
              ))}
            </div>

            <motion.div
              animate={{ y: [0, -2, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="bg-[#090D0B]/75 border border-amber-400/15 rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[10px]"
            >
              <div className="flex items-center gap-1.5 text-white font-semibold truncate">
                <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                <span className="truncate">التسبيق: 250 د.م</span>
              </div>
              <span className="text-amber-300 font-mono font-bold shrink-0">الباقي: 200 د.م</span>
            </motion.div>
          </motion.div>

          <div className="grid grid-cols-2 gap-2">
            {showcaseFeatures.map((feat, idx) => {
              const Icon = feat.icon
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.25 + idx * 0.07 }}
                  className="bg-white/10 backdrop-blur-md border border-white/10 rounded-xl p-2 flex items-center gap-2"
                >
                  <div className="w-7 h-7 rounded-lg bg-amber-400/20 text-amber-200 flex items-center justify-center shrink-0">
                    <Icon size={14} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-white truncate">{feat.title}</p>
                    <p className="text-[9px] text-amber-100/70 truncate">{feat.desc}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ⬅️ الجهة اليسرى: بطاقة التسجيل الزجاجية */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 md:p-12 pb-10 relative z-20">
        <div className="w-full max-w-xl bg-[#08110d]/65 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/15 p-7 sm:p-8 md:p-12">

          {success ? (
            <div className="text-center py-4">
              <div className="flex justify-center mb-6">
                <div className="w-20 h-20 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shadow-inner">
                  <Mail size={36} className="text-amber-300" />
                </div>
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight mb-3">تحقق من بريدك الإلكتروني</h2>
              <p className="text-amber-100/80 text-sm leading-relaxed max-w-sm mx-auto">
                أرسلنا رابط تأكيد الحساب إلى:
                <br />
                <span className="font-bold text-amber-200 my-2 inline-block bg-white/10 border border-white/15 px-3 py-1 rounded-xl text-base" dir="ltr">
                  {form.email}
                </span>
                <br />
                يرجى الضغط على الرابط المرسل لتفعيل حسابك، ثم سجل الدخول لبدء العمل.
              </p>
              <Link
                href="/login"
                className="mt-8 inline-flex items-center justify-center w-full py-3.5 rounded-2xl text-base font-bold text-white bg-gradient-to-r from-[#d97706] to-[#f59e0b] hover:from-[#f59e0b] hover:to-[#d97706] shadow-xl shadow-amber-500/25 border border-amber-300/20 transition-all"
              >
                الذهاب لتسجيل الدخول ←
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-2xl lg:text-3xl font-black text-white tracking-tight">سجل محلك</h2>
                <p className="text-sm text-amber-100/75 mt-2">أنشئ حسابك الإداري الآن وابدأ 7 أيام مجاناً</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-bold text-amber-50 mb-1.5">
                      اسمك الكامل
                    </label>
                    <input
                      type="text"
                      name="ownerName"
                      value={form.ownerName}
                      onChange={handleChange}
                      placeholder="محمد العلوي"
                      className="w-full py-3 px-4 text-sm rounded-2xl bg-white/10 border border-white/15 text-white placeholder-amber-200/40 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all duration-200"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-amber-50 mb-1.5">
                      اسم المحل
                    </label>
                    <input
                      type="text"
                      name="shopName"
                      value={form.shopName}
                      onChange={handleChange}
                      placeholder="محل خياطة النجمة"
                      className="w-full py-3 px-4 text-sm rounded-2xl bg-white/10 border border-white/15 text-white placeholder-amber-200/40 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all duration-200"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-amber-50 mb-1.5">
                    رقم الهاتف
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="0661234567"
                    className="w-full py-3.5 px-5 text-base rounded-2xl bg-white/10 border border-white/15 text-white placeholder-amber-200/40 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all duration-200"
                    required
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-amber-50 mb-1.5">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="example@gmail.com"
                    className="w-full py-3.5 px-5 text-base rounded-2xl bg-white/10 border border-white/15 text-white placeholder-amber-200/40 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all duration-200"
                    required
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-amber-50 mb-1.5">
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="8 أحرف على الأقل"
                      className="w-full py-3.5 px-5 text-base rounded-2xl bg-white/10 border border-white/15 text-white placeholder-amber-200/40 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all duration-200"
                      required
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-200/60 hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff size={22} /> : <Eye size={22} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-amber-50 mb-1.5">
                    تأكيد كلمة المرور
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="w-full py-3.5 px-5 text-base rounded-2xl bg-white/10 border border-white/15 text-white placeholder-amber-200/40 outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all duration-200"
                    required
                    dir="ltr"
                  />
                </div>

                {error && (
                  <div className="rounded-2xl bg-red-500/15 border border-red-400/30 px-4 py-3.5 text-sm text-red-200 flex items-center gap-2">
                    <span>⚠️</span> {error}
                  </div>
                )}

                <p className="text-xs text-amber-100/60 leading-relaxed pt-1">
                  بإنشاء الحساب، تقبل شروط الاستخدام وسياسة الخصوصية الخاصة بـ KhayatPro.
                </p>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl text-base font-bold text-white bg-gradient-to-r from-[#d97706] to-[#f59e0b] hover:from-[#f59e0b] hover:to-[#d97706] shadow-xl shadow-amber-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 mt-4 border border-amber-300/20"
                  disabled={loading}
                >
                  {loading ? <Loader2 size={20} className="animate-spin" /> : <Store size={20} />}
                  {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب مجاناً'}
                </button>
              </form>

              <p className="text-center text-sm text-amber-100/75 mt-8">
                لديك حساب بالفعل؟{' '}
                <Link href="/login" className="text-amber-300 font-extrabold hover:underline">
                  سجل الدخول
                </Link>
              </p>
            </>
          )}
        </div>
      </div>

      {/* ➡️ الجهة اليمنى (الحاسوب): واجهة الخياطة المغربية الإبداعية */}
      <div className="hidden lg:flex w-[47%] relative p-10 xl:p-12 flex-col justify-between overflow-hidden border-r border-amber-500/15">
        <div className="flex items-center justify-between relative z-10">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-amber-200 bg-amber-500/10 border border-amber-400/25 px-3.5 py-1.5 rounded-full backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            النظام الأول للخياط المغربي 🇲🇦
          </span>

          <div className="flex items-center gap-2.5 bg-white/5 px-4 py-2 rounded-2xl backdrop-blur-md border border-amber-400/20">
            <span className="text-white font-bold text-sm tracking-wider">
              Khayat<span className="text-amber-400">Pro</span>
            </span>
            <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-amber-400 to-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
              خ
            </span>
          </div>
        </div>

        <div className="w-full space-y-6 relative z-10 my-auto max-w-md mx-auto">
          <div className="text-center space-y-2.5">
            <h1 className="text-4xl font-black text-white leading-tight tracking-tight">
              إدارة محلك <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300">
                بشكل احترافي وذكي
              </span>
            </h1>
            <p className="text-amber-100/75 text-sm font-medium">
              من أخذ القياسات والموديلات إلى البروفة والتسليم — كل شيء منظم في مكان واحد
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-[#101714]/80 backdrop-blur-xl border border-amber-400/25 rounded-3xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-white text-xs font-bold">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
                  <Scissors size={16} />
                </div>
                <div>
                  <p className="font-extrabold text-white">جلابة مليفة بالراندة #0284</p>
                  <p className="text-[10px] text-amber-200/70 font-medium">الزبونة: سلمى العلمي</p>
                </div>
              </div>
              <span className="text-[11px] font-black text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-400/25">
                جاهزة للبروفة ✨
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {atelierMeasurements.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-[#090D0B]/70 border border-white/10 px-2 py-2 text-center"
                >
                  <p className="text-[10px] text-amber-200/70 font-medium">{m.label}</p>
                  <p className="text-xs font-black text-white mt-0.5" dir="ltr">{m.value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold">
                {atelierStages.map((s) => (
                  <span
                    key={s.step}
                    className={
                      s.done
                        ? 'text-emerald-300'
                        : s.active
                        ? 'text-amber-300'
                        : 'text-slate-400'
                    }
                  >
                    {s.done ? '✓ ' : '● '}
                    {s.step}
                  </span>
                ))}
              </div>
              <div className="h-2 w-full rounded-full bg-[#090D0B] overflow-hidden border border-white/10">
                <motion.div
                  initial={{ width: '40%' }}
                  animate={{ width: ['72%', '88%', '78%'] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                />
              </div>
            </div>

            <motion.div
              animate={{ y: [0, -2, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="bg-[#090D0B]/75 border border-amber-400/15 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 text-white font-semibold">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>التسبيق: 250 د.م</span>
              </div>
              <span className="text-amber-300 font-mono font-bold">الباقي: 200 د.م</span>
            </motion.div>
          </motion.div>

          <div className="grid grid-cols-2 gap-3 text-right text-white">
            {showcaseFeatures.map((feat, idx) => {
              const Icon = feat.icon
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.15 + idx * 0.08 }}
                  className="bg-white/5 p-3.5 rounded-2xl border border-amber-400/15 backdrop-blur-md flex items-center gap-2.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-amber-400/15 text-amber-300 flex items-center justify-center shrink-0">
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-xs truncate">{feat.title}</p>
                    <p className="text-[10px] text-amber-100/70 mt-0.5 truncate">{feat.desc}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 text-center text-[11px] text-amber-200/55 font-medium">
          © {new Date().getFullYear()} KhayatPro — مصمم خصيصاً للخياط المغربي 🇲🇦
        </div>
      </div>
    </div>
  )
}