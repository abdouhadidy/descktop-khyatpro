'use client'

import { useState } from 'react'
import {
  Loader2,
  Save,
  Store,
  Phone,
  MapPin,
  Palette,
  LogOut,
  Hash,
  Upload,
  Image as ImageIcon,
  Printer,
  FileText,
  Eye,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { enqueueSync, isBrowserOnline } from '@/lib/db'
import { useRouter } from 'next/navigation'

interface Shop {
  id: string
  name: string
  phone: string | null
  address: string | null
  theme_color: string
  invoice_start_number: number
  logo_url: string | null
  paper_size?: '58mm' | '80mm'
  footer_text?: string | null
  show_logo?: boolean
  show_phone?: boolean
}

const presetColors = [
  '#d97706',
  '#059669',
  '#dc2626',
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#0f766e',
  '#0f172a',
]

export default function SettingsClient({ shop }: { shop: Shop }) {
  const router = useRouter()
  const supabase = createClient()

  const [form, setForm] = useState({
    name: shop.name || '',
    phone: shop.phone || '',
    address: shop.address || '',
    theme_color: shop.theme_color || '#d97706',
    invoice_start_number: shop.invoice_start_number || 1,
    logo_url: shop.logo_url || '',
    paper_size: shop.paper_size || '58mm',
    footer_text: shop.footer_text || 'بعد 3 أشهر لسنا مسؤولين عن الضياع',
    show_logo: shop.show_logo !== undefined ? shop.show_logo : true,
    show_phone: shop.show_phone !== undefined ? shop.show_phone : true,
  })

  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return

    if (!isBrowserOnline()) {
      alert('الاتصال بالإنترنت غير متوفر؛ رفع الشعار يتطلب اتصالاً مباشراً.')
      return
    }

    try {
      setUploading(true)

      const file = e.target.files[0]
      const fileExt = file.name.split('.').pop()
      const filePath = `${shop.id}/logo-${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('logos')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('logos').getPublicUrl(filePath)
      setForm((p) => ({ ...p, logo_url: data.publicUrl }))
    } catch (error) {
      console.warn('Error uploading logo:', error)
      alert('حدث خطأ أثناء رفع الشعار، يرجى المحاولة مرة أخرى.')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setSuccess(false)

    const payload = {
      name: form.name,
      phone: form.phone,
      address: form.address,
      theme_color: form.theme_color,
      invoice_start_number: Number(form.invoice_start_number),
      logo_url: form.logo_url,
      paper_size: form.paper_size,
      footer_text: form.footer_text,
      show_logo: form.show_logo,
      show_phone: form.show_phone,
    }

    if (!isBrowserOnline()) {
      try {
        await enqueueSync('shops', 'update', shop.id, payload)
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      } catch (queueErr) {
        console.warn('Error queueing offline shop settings:', queueErr)
        alert('تعذر حفظ الإعدادات محلياً.')
      } finally {
        setLoading(false)
      }
      return
    }

    try {
      const { error } = await supabase
        .from('shops')
        .update(payload)
        .eq('id', shop.id)

      if (!error) {
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
        if (isBrowserOnline()) {
          router.refresh()
        }
      } else {
        console.warn('Shop update queued for sync:', error)
        await enqueueSync('shops', 'update', shop.id, payload)
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (err) {
      console.warn('Network fallback while updating shop:', err)
      await enqueueSync('shops', 'update', shop.id, payload)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      setLogoutLoading(true)
      if (isBrowserOnline()) {
        const { error } = await supabase.auth.signOut()
        if (error) throw error
      }
      router.replace('/login')
      if (isBrowserOnline()) {
        router.refresh()
      }
    } catch (error) {
      console.warn('Error logging out:', error)
      alert('حدث خطأ أثناء تسجيل الخروج، يرجى المحاولة مرة أخرى.')
    } finally {
      setLogoutLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-xl bg-[#020617]/80 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500/60 focus:outline-none transition-colors'

  return (
    <div className="space-y-5 max-w-2xl mx-auto pb-10" dir="rtl">
      <div>
        <h2 className="text-xl font-black text-white">إعدادات المحل</h2>
        <p className="text-xs text-slate-400 mt-1">
          تخصيص بيانات ومظهر محلك وشكل الفاتورة الحرارية
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* شعار المحل */}
        <div className="rounded-3xl bg-[#0b1120]/85 backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <ImageIcon size={16} className="text-amber-400" />
            شعار (لوغو) المحل
          </h3>

          <div className="flex flex-col items-center justify-center p-5 bg-[#020617]/60 rounded-2xl border border-dashed border-white/15">
            <div className="relative w-20 h-20 rounded-full border border-white/15 bg-slate-900 flex items-center justify-center overflow-hidden mb-3">
              {form.logo_url ? (
                <img
                  src={form.logo_url}
                  alt="Shop Logo"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="text-slate-500" size={28} />
              )}
              {uploading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white backdrop-blur-[1px]">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              )}
            </div>

            <label className="cursor-pointer bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all">
              <Upload size={14} />
              {uploading ? 'جاري الرفع...' : 'اختر صورة الشعار'}
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
            <p className="text-[11px] text-slate-400 mt-2">
              يفضل استخدام صورة مربعة بحجم صغير وبصيغة PNG أو JPG.
            </p>
          </div>
        </div>

        {/* بيانات المحل والترقيم */}
        <div className="rounded-3xl bg-[#0b1120]/85 backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Store size={16} className="text-amber-400" />
            بيانات المحل والترقيم
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              اسم المحل *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="دار الخياطة المغربية"
              className={inputClass}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Phone size={12} className="text-amber-400" />
                رقم الهاتف
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="0661234567"
                className={inputClass}
                dir="ltr"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Hash size={12} className="text-amber-400" />
                رقم بداية الفواتير
              </label>
              <input
                type="number"
                value={form.invoice_start_number}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    invoice_start_number: Number(e.target.value),
                  }))
                }
                placeholder="مثال: 100"
                className={inputClass}
                min="1"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <MapPin size={12} className="text-amber-400" />
              العنوان
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="شارع الفداء، الدار البيضاء"
              className={inputClass}
            />
          </div>
        </div>

        {/* إعدادات الطابعة والفاتورة */}
        <div className="rounded-3xl bg-[#0b1120]/85 backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Printer size={16} className="text-emerald-400" />
            إعدادات الطابعة والفاتورة
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                مقاس ورق الفاتورة الافتراضي
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, paper_size: '58mm' }))}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    form.paper_size === '58mm'
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/10 bg-[#020617]/60 text-slate-400 hover:text-white'
                  }`}
                >
                  <Printer size={14} /> 58mm (صغير)
                </button>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, paper_size: '80mm' }))}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    form.paper_size === '80mm'
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/10 bg-[#020617]/60 text-slate-400 hover:text-white'
                  }`}
                >
                  <Printer size={14} /> 80mm (كبير)
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <label className="flex items-center justify-between p-3 bg-[#020617]/60 border border-white/10 rounded-xl cursor-pointer hover:border-white/20 transition-colors">
                <span className="text-xs font-medium text-slate-200 flex items-center gap-2">
                  <Eye size={14} className="text-slate-400" /> إظهار الشعار (اللوغو) في الفاتورة
                </span>
                <input
                  type="checkbox"
                  checked={form.show_logo}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, show_logo: e.target.checked }))
                  }
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 bg-[#020617]/60 border border-white/10 rounded-xl cursor-pointer hover:border-white/20 transition-colors">
                <span className="text-xs font-medium text-slate-200 flex items-center gap-2">
                  <Phone size={14} className="text-slate-400" /> إظهار رقم الهاتف في الفاتورة
                </span>
                <input
                  type="checkbox"
                  checked={form.show_phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, show_phone: e.target.checked }))
                  }
                  className="w-4 h-4 accent-emerald-500 rounded"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-white/10">
              <label className="text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <FileText size={12} className="text-emerald-400" />
                ملاحظة أسفل الفاتورة
              </label>
              <textarea
                value={form.footer_text}
                onChange={(e) =>
                  setForm((p) => ({ ...p, footer_text: e.target.value }))
                }
                rows={2}
                placeholder="مثال: بعد 3 أشهر لسنا مسؤولين عن الضياع"
                className={`${inputClass} text-xs`}
              />
            </div>
          </div>
        </div>

        {/* لون هوية الفاتورة */}
        <div className="rounded-3xl bg-[#0b1120]/85 backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Palette size={16} className="text-amber-400" />
            لون هوية الفاتورة
          </h3>

          <div className="flex gap-3 flex-wrap">
            {presetColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setForm((p) => ({ ...p, theme_color: color }))}
                className={`w-9 h-9 rounded-xl border-2 transition-all ${
                  form.theme_color === color
                    ? 'border-white scale-110 shadow-lg'
                    : 'border-white/15 hover:scale-105'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.theme_color}
              onChange={(e) =>
                setForm((p) => ({ ...p, theme_color: e.target.value }))
              }
              className="w-12 h-10 rounded-xl border border-white/15 cursor-pointer p-1 bg-[#020617]"
            />
            <div>
              <p className="text-xs font-semibold text-slate-200">لون مخصص</p>
              <p className="text-xs text-slate-400 font-mono" dir="ltr">
                {form.theme_color}
              </p>
            </div>
          </div>
        </div>

        {success && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/35 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
            <span>✅</span> تم حفظ الإعدادات بنجاح
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          disabled={loading || uploading}
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Save size={18} />
          )}
          {loading ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
        </button>
      </form>

      <div className="rounded-3xl bg-[#0b1120]/85 border border-rose-500/20 p-5 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-white">إنهاء الجلسة</p>
          <p className="text-xs text-slate-400 mt-0.5">
            سيتم تسجيل خروجك من هذا الجهاز فوراً
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={logoutLoading}
          className="flex items-center gap-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border border-rose-500/30 disabled:opacity-50"
        >
          {logoutLoading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <LogOut size={18} />
          )}
          {logoutLoading ? 'جاري الخروج...' : 'تسجيل الخروج'}
        </button>
      </div>
    </div>
  )
}