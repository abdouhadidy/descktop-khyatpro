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
import { useRouter } from 'next/navigation'
import { MagicCard } from '@/components/ui/magic-card'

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
  '#d97706',
  '#7c3aed',
  '#db2777',
  '#d97706',
  '#000000',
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
    footer_text: shop.footer_text || '⚠️ بعد 3 أشهر لسنا مسؤولين عن الضياع',
    show_logo: shop.show_logo !== undefined ? shop.show_logo : true,
    show_phone: shop.show_phone !== undefined ? shop.show_phone : true,
  })

  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (!e.target.files || e.target.files.length === 0) return
      setUploading(true)

      const file = e.target.files[0]
      const fileExt = file.name.split('.').pop()
      const fileName = `${shop.id}/logo-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('logos')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('logos').getPublicUrl(filePath)

      setForm((p) => ({ ...p, logo_url: data.publicUrl }))
    } catch (error) {
      console.error('Error uploading logo:', error)
      alert('حدث خطأ أثناء رفع اللوغو، يرجى المحاولة مرة أخرى.')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setSuccess(false)

    const { error } = await supabase
      .from('shops')
      .update({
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
      })
      .eq('id', shop.id)

    if (!error) {
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
      router.refresh()
    } else {
      console.error('Error updating shop:', error)
      alert('حدث خطأ أثناء حفظ الإعدادات.')
    }

    setLoading(false)
  }

  const handleLogout = async () => {
    try {
      setLogoutLoading(true)
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      router.replace('/login')
      router.refresh()
    } catch (error) {
      console.error('Error logging out:', error)
      alert('حدث خطأ أثناء تسجيل الخروج، يرجى المحاولة مرة أخرى.')
    } finally {
      setLogoutLoading(false)
    }
  }

  return (
    <div className="space-y-5 max-w-xl" dir="rtl">
      <div>
        <h2 className="text-lg font-bold text-gray-900">إعدادات المحل</h2>
        <p className="text-xs text-gray-400 mt-0.5">
          تخصيص بيانات ومظهر محلك وشكل الفاتورة الحرارية
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* شعار (لوغو) المحل */}
        <MagicCard
          className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4"
          gradientColor="rgba(59, 130, 246, 0.1)"
        >
          <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
            <ImageIcon size={16} className="text-blue-600" />
            شعار (لوغو) المحل
          </h3>

          <div className="flex flex-col items-center justify-center p-4 bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
            <div className="relative w-20 h-20 rounded-full border border-gray-200 bg-white flex items-center justify-center overflow-hidden shadow-inner mb-3">
              {form.logo_url ? (
                <img
                  src={form.logo_url}
                  alt="Shop Logo"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImageIcon className="text-gray-300" size={28} />
              )}
              {uploading && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white backdrop-blur-[1px]">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              )}
            </div>

            <label className="cursor-pointer bg-white border border-gray-200 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm hover:bg-gray-50 flex items-center gap-1.5 transition-all relative z-10">
              <Upload size={14} className="text-gray-500" />
              {uploading ? 'جاري الرفع...' : 'اختر صورة اللوغو'}
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
            <p className="text-[10px] text-gray-400 mt-2">
              يفضل استخدام صورة مربعة بحجم صغير وبصيغة PNG أو JPG.
            </p>
          </div>
        </MagicCard>

        {/* بيانات المحل والترقيم */}
        <MagicCard
          className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4"
          gradientColor="rgba(59, 130, 246, 0.15)"
        >
          <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
            <Store size={16} className="text-blue-600" />
            بيانات المحل والترقيم
          </h3>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">
              اسم المحل *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="محل خياطة النجمة"
              className="input-base bg-transparent"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                <Phone size={12} />
                رقم الهاتف
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="0661234567"
                className="input-base bg-transparent"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                <Hash size={12} className="text-blue-600" />
                رقم بداية الفواتير التقليدية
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
                placeholder="مثال: 2215"
                className="input-base bg-transparent"
                min="1"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5 flex items-center gap-1">
              <MapPin size={12} />
              العنوان
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              placeholder="شارع الفداء، الدار البيضاء"
              className="input-base bg-transparent"
            />
          </div>
        </MagicCard>

        {/* 🖨️ تخصيص الفاتورة الحرارية (Thermal Ticket Settings) */}
        <MagicCard
          className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4"
          gradientColor="rgba(16, 185, 129, 0.15)"
        >
          <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
            <Printer size={16} className="text-emerald-600" />
            إعدادات الطابعة والفاتورة (Ticket)
          </h3>

          <div className="space-y-4">
            {/* مقاس ورق الطابعة */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">
                مقاس ورق الفاتورة الافتراضي
              </label>
              <div className="grid grid-cols-2 gap-3 relative z-10">
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, paper_size: '58mm' }))}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    form.paper_size === '58mm'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm'
                      : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Printer size={14} /> 58mm (صغير)
                </button>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, paper_size: '80mm' }))}
                  className={`p-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    form.paper_size === '80mm'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm'
                      : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Printer size={14} /> 80mm (كبير)
                </button>
              </div>
            </div>

            {/* الخيارات المرئية (إظهار/إخفاء) */}
            <div className="space-y-2 pt-2 border-t border-gray-100 relative z-10">
              <label className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100/80 transition-colors">
                <span className="text-xs font-medium text-gray-700 flex items-center gap-2">
                  <Eye size={14} className="text-gray-500" /> إظهار الشعار (اللوغو) فـ الفاتورة
                </span>
                <input
                  type="checkbox"
                  checked={form.show_logo}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, show_logo: e.target.checked }))
                  }
                  className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100/80 transition-colors">
                <span className="text-xs font-medium text-gray-700 flex items-center gap-2">
                  <Phone size={14} className="text-gray-500" /> إظهار رقم الهاتف فـ الفاتورة
                </span>
                <input
                  type="checkbox"
                  checked={form.show_phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, show_phone: e.target.checked }))
                  }
                  className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
                />
              </label>
            </div>

            {/* نص أسفل الفاتورة (Notice / Footer) */}
            <div className="pt-2 border-t border-gray-100">
              <label className="block text-xs font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                <FileText size={12} className="text-emerald-600" />
                ملاحظة أسفل الفاتورة (Footer)
              </label>
              <textarea
                value={form.footer_text}
                onChange={(e) =>
                  setForm((p) => ({ ...p, footer_text: e.target.value }))
                }
                rows={2}
                placeholder="مثال: ⚠️ بعد 3 أشهر لسنا مسؤولين عن الضياع"
                className="input-base bg-transparent text-xs"
              />
            </div>
          </div>
        </MagicCard>

        {/* لون هوية الفاتورة */}
        <MagicCard
          className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4"
          gradientColor={`${form.theme_color}25`}
        >
          <h3 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
            <Palette size={16} className="text-blue-600" />
            لون هوية الفاتورة
          </h3>

          <div className="flex gap-3 flex-wrap relative z-10">
            {presetColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setForm((p) => ({ ...p, theme_color: color }))}
                className={`w-9 h-9 rounded-xl border-2 transition-all ${
                  form.theme_color === color
                    ? 'border-gray-900 scale-110'
                    : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <div className="flex items-center gap-3 relative z-10">
            <input
              type="color"
              value={form.theme_color}
              onChange={(e) =>
                setForm((p) => ({ ...p, theme_color: e.target.value }))
              }
              className="w-12 h-10 rounded-xl border border-gray-200 cursor-pointer p-1 bg-transparent"
            />
            <div>
              <p className="text-xs font-medium text-gray-700">لون مخصص</p>
              <p className="text-xs text-gray-400 font-mono">
                {form.theme_color}
              </p>
            </div>
          </div>
        </MagicCard>

        {success && (
          <div className="rounded-xl bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-600 flex items-center gap-2">
            <span>✅</span> تم حفظ الإعدادات بنجاح
          </div>
        )}

        <button
          type="submit"
          className="btn-primary relative z-10 w-full"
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

      <div className="bg-white rounded-2xl border border-red-100 p-5 shadow-sm flex items-center justify-between mt-6">
        <div>
          <p className="text-sm font-semibold text-gray-900">إنهاء الجلسة</p>
          <p className="text-xs text-gray-400 mt-0.5">
            سيتم تسجيل خروجك من هذا الجهاز فوراً
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={logoutLoading}
          className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all border border-red-200/60 disabled:opacity-50 relative z-10"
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