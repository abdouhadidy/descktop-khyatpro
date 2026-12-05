'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Lock, CheckCircle2, Loader2, AlertCircle } from 'lucide-react'

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [verifying, setVerifying] = useState(true)

  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()

    const initResetSession = async () => {
      try {
        // 1. قراءة الـ Tokens من الرابط (فاش كيكليكي الكليان من الإيميل)
        const hash = window.location.hash
        if (hash) {
          const params = new URLSearchParams(hash.replace('#', '?'))
          const accessToken = params.get('access_token')
          const refreshToken = params.get('refresh_token')

          if (accessToken && refreshToken) {
            // تثبيت الـ Session باستخدام الـ Tokens الآتيين من الإيميل
            const { error: sessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })

            if (sessionError) {
              setError('انتهت صلاحية رابط إعادة التعيين أو أنه غير صالح.')
              setVerifying(false)
              return
            }
          }
        }

        // 2. التحقق من وجود Session قائمة للمستخدم
        const { data: { session } } = await supabase.auth.getSession()

        if (!session) {
          setError('رابط التعيين غير صالح أو انتهت صلاحيته. يرجى طلب رابط جديد.')
        }
      } catch (err) {
        setError('حدث خطأ أثناء التحقق من الرابط.')
      } finally {
        setVerifying(false)
      }
    }

    // الاستماع لأي تغيير فـ حالة Auth (مثل PASSWORD_RECOVERY)
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setVerifying(false)
      }
    })

    initResetSession()

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [])

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين!')
      return
    }

    setLoading(true)
    setError('')

    const supabase = createClient()

    // تحديث كلمة المرور فـ Supabase للمستخدم الحالي
    const { error } = await supabase.auth.updateUser({ password })

    setLoading(false)

    if (error) {
      setError(`خطأ: ${error.message}`)
    } else {
      setSuccess(true)
      setTimeout(() => {
        router.push('/login')
      }, 2500)
    }
  }

  if (verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4" dir="rtl">
        <div className="flex items-center gap-2 text-gray-600 text-sm font-bold bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <Loader2 className="animate-spin text-blue-600" size={20} />
          جاري التحقق من رابط التعيين...
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4" dir="rtl">
      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Lock size={24} />
          </div>
          <h1 className="text-xl font-bold text-gray-900">تعيين كلمة مرور جديدة</h1>
          <p className="text-xs text-gray-500 mt-1">أدخل كلمة المرور الجديدة لحسابك في KhayatPro</p>
        </div>

        {success ? (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center space-y-2">
            <CheckCircle2 size={32} className="text-green-600 mx-auto" />
            <p className="text-sm font-bold text-green-800">تم تغيير كلمة المرور بنجاح! 🎉</p>
            <p className="text-xs text-green-600">جاري تحويلك لصفحة تسجيل الدخول...</p>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            {error && (
              <div className="bg-red-50 text-red-600 text-xs p-3 rounded-xl border border-red-100 flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">كلمة المرور الجديدة</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 bg-gray-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">تأكيد كلمة المرور</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 bg-gray-50/50"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 text-white font-bold py-2.5 rounded-xl text-sm hover:bg-green-700 transition-colors shadow-sm disabled:opacity-50"
            >
              {loading ? 'جاري الحفظ...' : 'حفظ كلمة المرور الجديدة 🔒'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
