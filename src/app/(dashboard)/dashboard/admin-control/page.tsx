'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { isBrowserOnline } from '@/lib/db'
import { useRouter } from 'next/navigation'
import { ShieldCheck, RefreshCw, CheckCircle, XCircle, Layers, Mail, WifiOff } from 'lucide-react'

const planNames: Record<string, string> = {
  'monthly': '📦 باقة احترافية (شهرية)',
  'yearly': '🚀 باقة التميز (سنوية)',
  'pro': '📦 باقة برو (عادية)',
  'free': '⏳ باقة تجريبية',
}

export default function AdminControlPage() {
  const supabase = createClient()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [shopsWithSubs, setShopsWithSubs] = useState<any[]>([])
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null)

  useEffect(() => {
    const initPage = async () => {
      if (!isBrowserOnline()) {
        setOfflineNotice('الاتصال بالإنترنت غير متوفر حالياً. لوحة السوبر أدمن تتطلب اتصالاً مباشراً بقاعدة البيانات.')
        setLoading(false)
        return
      }

      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user || user.email !== 'hadidyjad@gmail.com') {
          router.push('/dashboard')
          return
        }
        await fetchData()
      } catch (err) {
        console.error('Error initializing Superadmin page:', err)
        setOfflineNotice('تعذر الاتصال بالخادم حالياً.')
        setLoading(false)
      }
    }
    void initPage()
  }, [])

  const fetchData = async () => {
    if (!isBrowserOnline()) {
      setOfflineNotice('الاتصال بالإنترنت غير متوفر حالياً. تعذر تحديث بيانات الاشتراكات.')
      setLoading(false)
      return
    }

    setLoading(true)
    setOfflineNotice(null)

    try {
      const { data: shops } = await supabase
        .from('shops_with_owners')
        .select('id, name, owner_id, owner_email')

      if (shops) {
        const updatedList = await Promise.all(
          shops.map(async (shop) => {
            const { data: sub } = await supabase
              .from('subscriptions')
              .select('id, status, end_date, plan_type')
              .eq('shop_id', shop.id)
              .single()

            return {
              ...shop,
              subId: sub?.id,
              status: sub?.status || 'لا يوجد اشتراك',
              planType: sub?.plan_type || 'monthly',
              endDate: sub?.end_date ? new Date(sub.end_date).toLocaleDateString('fr-FR') : 'غير محدد'
            }
          })
        )
        setShopsWithSubs(updatedList)
      }
    } catch (err) {
      console.error('Error fetching Superadmin data:', err)
      setOfflineNotice('حدث خطأ في الشبكة أثناء جلب البيانات.')
    } finally {
      setLoading(false)
    }
  }

  const handleActivateSubscription = async (shopId: string, subId: string, planType: string) => {
    if (!isBrowserOnline()) {
      setOfflineNotice('لا يمكن تفعيل الباقة بدون اتصال بالإنترنت.')
      return
    }

    try {
      let daysToAdd = 30
      if (planType === 'yearly') {
        daysToAdd = 365
      }

      const calculatedEndDate = new Date()
      calculatedEndDate.setDate(calculatedEndDate.getDate() + daysToAdd)
      const finalIsoDate = calculatedEndDate.toISOString()

      if (subId) {
        await supabase
          .from('subscriptions')
          .update({
            status: 'active',
            end_date: finalIsoDate,
            plan_type: planType
          })
          .eq('id', subId)
      } else {
        await supabase
          .from('subscriptions')
          .insert({
            shop_id: shopId,
            status: 'active',
            end_date: finalIsoDate,
            plan_type: planType
          })
      }

      const readablePlan = planNames[planType] || 'الجديدة'
      await supabase.from('notifications').insert({
        shop_id: shopId,
        title: '🎉 تم تفعيل باقتكم بنجاح!',
        message: `مرحباً بك! قام السوبر أدمن بتفعيل حسابكم رسميًا في "${readablePlan}". جميع الخصائص شغالة الآن. شكرًا لثقتكم!`,
        type: 'system_alert',
        is_read: false
      })

      await fetchData()
    } catch (err) {
      console.error('Error activating subscription:', err)
      setOfflineNotice('تعذر إتمام عملية التفعيل بسبب مشكلة في الاتصال.')
    }
  }

  const handleDeactivateSubscription = async (subId: string) => {
    if (!subId) return
    if (!isBrowserOnline()) {
      setOfflineNotice('لا يمكن توقيف الاشتراك بدون اتصال بالإنترنت.')
      return
    }

    try {
      await supabase
        .from('subscriptions')
        .update({ status: 'expired', end_date: new Date().toISOString() })
        .eq('id', subId)

      await fetchData()
    } catch (err) {
      console.error('Error deactivating subscription:', err)
      setOfflineNotice('تعذر توقيف الاشتراك بسبب مشكلة في الاتصال.')
    }
  }

  const handlePlanChangeInUI = (shopId: string, newPlan: string) => {
    setShopsWithSubs(prev =>
      prev.map(item => item.id === shopId ? { ...item, planType: newPlan } : item)
    )
  }

  if (loading) return <div className="p-8 text-center text-sm text-gray-500">جاري تحميل لوحة التحكم العليا...</div>

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center gap-3 bg-[#101714] text-white p-6 rounded-2xl shadow-md">
        <ShieldCheck size={36} className="text-emerald-400" />
        <div>
          <h2 className="text-xl font-bold">لوحة التحكم العليا للـ Superadmin</h2>
          <p className="text-xs text-slate-300 mt-0.5">منظومة تفعيل الباقات الذكية (الشهري والسنوي) مع نظام الإشعارات الفورية</p>
        </div>
      </div>

      {offlineNotice && (
        <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs font-bold">
          <WifiOff size={16} className="shrink-0 text-amber-600" />
          <span>{offlineNotice}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
          <span className="font-bold text-sm text-gray-800">إدارة طلبات واشتراكات المحلات الخياطة الحالية</span>
          <button
            type="button"
            onClick={() => void fetchData()}
            className="text-gray-500 hover:text-gray-900 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50/70 text-gray-400 text-xs font-bold uppercase border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">اسم المحل</th>
                <th className="px-6 py-4">بريد صاحب المحل</th>
                <th className="px-6 py-4">الباقة المطلوبة/الحالية</th>
                <th className="px-6 py-4">حالة الاشتراك</th>
                <th className="px-6 py-4">تاريخ الانتهاء</th>
                <th className="px-6 py-4 text-center">إجراءات التحكم الذكي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {shopsWithSubs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-xs text-gray-400">
                    لا توجد بيانات معروضة حالياً.
                  </td>
                </tr>
              ) : (
                shopsWithSubs.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-900">{item.name}</td>

                    <td className="px-6 py-4 text-gray-600 text-xs font-medium">
                      <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2 py-1 rounded-md w-fit border border-slate-100">
                        <Mail size={13} className="text-slate-400" />
                        <span>{item.owner_email || 'غير متوفر'}</span>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Layers size={14} className="text-gray-400" />
                        <select
                          value={item.planType}
                          onChange={(e) => handlePlanChangeInUI(item.id, e.target.value)}
                          className="bg-gray-50 border border-gray-200 text-gray-700 text-xs rounded-lg px-2 py-1 focus:ring-1 focus:ring-blue-500 focus:outline-none font-medium"
                        >
                          <option value="monthly">{planNames['monthly']}</option>
                          <option value="yearly">{planNames['yearly']}</option>
                          <option value="pro">{planNames['pro']}</option>
                        </select>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        item.status === 'active' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                      }`}>
                        {item.status === 'active' ? '✅ نشط' : `❌ ${item.status}`}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-gray-500 text-xs font-medium">{item.endDate}</td>

                    <td className="px-6 py-4 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleActivateSubscription(item.id, item.subId, item.planType)}
                        className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-2 rounded-lg transition-colors shadow-sm"
                      >
                        <CheckCircle size={14} />
                        تفعيل الباقة المحددة
                      </button>

                      {item.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => void handleDeactivateSubscription(item.subId)}
                          className="flex items-center gap-1 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold px-3 py-2 rounded-lg transition-colors"
                        >
                          <XCircle size={14} />
                          إلغاء وتوقيف
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
```[cite: 17]

Wash b9a chi milaf akhor f `dashboard` kaytla3 fih `Failed to fetch` mli kat9ta3 l-connexion?