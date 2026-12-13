'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { KeyRound, Mail, MessageCircle, ArrowRight, CheckCircle2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { isBrowserOnline } from '@/lib/db'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  // 📞 رقم الهاتف المباشر الخاص بك لاستقبال طلبات الدعم عبر الواتساب
  const adminWhatsApp = '212681274081'

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (!isBrowserOnline()) {
      setLoading(false)
      setError('لا يوجد اتصال بالإنترنت، حاول مرة أخرى عند عودة الاتصال.')
      return
    }

    try {
      const supabase = createClient()

      // إرسال رابط التعيين عبر البريد الإلكتروني من Supabase
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (error) {
        setError('حدث خطأ أثناء إرسال الإيميل، تأكد من صحة البريد الإلكتروني.')
      } else {
        setSent(true)
      }
    } catch (err) {
      console.warn('Reset password request failed:', err)
      setError('حدث خطأ أثناء إرسال الإيميل، تأكد من صحة البريد الإلكتروني.')
    } finally {
      setLoading(false)
    }
  }

  const handleWhatsAppHelp = () => {
    const message = `السلام عليكم، نسيت كلمة المرور الخاصة بحسابي في نظام KhayatPro. أرغب في مساعدتي لإعادة تعيينها.`
    window.open(`https://wa.me/${adminWhatsApp}?text=${encodeURIComponent(message)}`, '_blank')
  }

  return (
    <div
      className="fixed inset-0 z-50 min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#08110d] via-[#14261d] to-[#d97706] p-4 overflow-y-auto"
      dir="rtl"
    >
      {/* خلفية زخرفية موحدة */}
      <div
        className="fixed inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(103,232,249,0.7) 1px, transparent 1px)',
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

      <div className="relative z-10 w-full max-w-md space-y-5">
        {/* الشعار العلوي */}
        <div className="flex justify-center">
          <div className="flex items-center gap-2.5 bg-white/10 px-4 py-2 rounded-2xl backdrop-blur-md border border-white/15">
            <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-cyan-400 to-teal-600 text-white font-black flex items-center justify-center text-sm shadow">
              ت
            </span>
            <span className="text-white font-extrabold text-sm tracking-wider">KhayatPro</span>
          </div>
        </div>

        {/* البطاقة الزجاجية */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-[#08110d]/65 backdrop-blur-2xl p-6 sm:p-8 rounded-3xl shadow-2xl border border-white/15 w-full"
        >
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-amber-500/15 border border-amber-400/30 text-amber-300 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
              <KeyRound size={24} />
            </div>
            <h1 className="text-xl font-black text-white">استرجاع كلمة المرور</h1>
            <p className="text-xs text-amber-100/75 mt-1">اختر الطريقة المناسبة لك لإعادة تعيين الحساب</p>
          </div>

          {sent ? (
            <div className="bg-emerald-500/15 border border-emerald-400/30 rounded-2xl p-4 text-center space-y-3">
              <CheckCircle2 size={32} className="text-emerald-400 mx-auto" />
              <p className="text-sm font-bold text-white">تم إرسال رابط التعيين بنجاح!</p>
              <p className="text-xs text-amber-100/80">
                تفقد علبة الرسائل (أو الـ Spam) في بريدك الإلكتروني لكتابة كلمة مرور جديدة.
              </p>
              <Link href="/login" className="inline-block mt-2 text-xs font-bold text-amber-300 hover:underline">
                العودة لتسجيل الدخول
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {error && (
                <div className="bg-red-500/15 text-red-200 text-xs p-3 rounded-2xl border border-red-400/30 text-center">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-cyan-50 mb-1.5">البريد الإلكتروني المسجل</label>
                <div className="relative">
                  <Mail size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-cyan-200/60" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    dir="ltr"
                    className="w-full bg-white/10 border border-white/15 rounded-2xl pr-10 pl-4 py-3 text-sm text-white placeholder-cyan-200/40 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-cyan-400/25 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-[#d97706] to-[#f59e0b] hover:from-[#f59e0b] hover:to-[#d97706] shadow-xl shadow-amber-500/20 transition-all border border-cyan-300/20 disabled:opacity-50"
              >
                {loading ? 'جاري الإرسال...' : 'إرسال رابط التعيين عبر Gmail'}
              </button>
            </form>
          )}

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#082238] px-3 py-0.5 rounded-full text-amber-100/70 border border-white/10">
                أو عبر الواتساب
              </span>
            </div>
          </div>

          <button
            onClick={handleWhatsAppHelp}
            type="button"
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3 rounded-2xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 border border-emerald-400/20"
          >
            <MessageCircle size={18} />
            المساعدة عبر الواتساب مباشرة
          </button>

          <div className="mt-6 text-center">
            <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-cyan-200 transition-colors">
              <ArrowRight size={14} /> العودة لصفحة الدخول
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
