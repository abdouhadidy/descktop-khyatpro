'use client'

import { useState, useEffect } from 'react'
import {
  Search,
  ShoppingCart,
  Plus,
  Loader2,
  Check,
  Edit2,
  Save,
  X,
  Trash2,
  Layers,
  Tag,
  Sparkles,
  LayoutGrid,
  List,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface Service {
  id: string
  name: string
  service_type: string
  price: number
  shop_id: string | null
}

interface ServicesClientProps {
  services: Service[]
  shopId: string
}

const DEFAULT_ARTICLES = [
  // خياطة تقليدية
  { name: 'جلابة رجال', type: 'خياطة تقليدية', price: 180 },
  { name: 'جلابة نساء', type: 'خياطة تقليدية', price: 220 },
  { name: 'جلابة صوف', type: 'خياطة تقليدية', price: 250 },
  { name: 'قفطان', type: 'خياطة تقليدية', price: 280 },
  { name: 'تكشيطة', type: 'خياطة تقليدية', price: 450 },
  { name: 'لباس عروس', type: 'خياطة تقليدية', price: 900 },
  { name: 'جبادور-2', type: 'خياطة تقليدية', price: 220 },
  { name: 'جبادور سلهام', type: 'خياطة تقليدية', price: 320 },
  { name: 'قميص', type: 'خياطة تقليدية', price: 140 },
  { name: 'عباية', type: 'خياطة تقليدية', price: 160 },
  { name: 'فوقية', type: 'خياطة تقليدية', price: 130 },
  { name: 'خمار', type: 'خياطة تقليدية', price: 60 },
  { name: 'شال كاب', type: 'خياطة تقليدية', price: 70 },
  { name: 'زيف', type: 'خياطة تقليدية', price: 40 },
  { name: 'سروال قندريسي', type: 'خياطة تقليدية', price: 90 },

  // خياطة عصرية
  { name: 'كوستيم', type: 'خياطة عصرية', price: 650 },
  { name: 'فيستة', type: 'خياطة عصرية', price: 320 },
  { name: 'مونطو', type: 'خياطة عصرية', price: 380 },
  { name: 'سروال الثوب', type: 'خياطة عصرية', price: 140 },
  { name: 'قميجة', type: 'خياطة عصرية', price: 120 },
  { name: 'كسوة طويلة', type: 'خياطة عصرية', price: 240 },
  { name: 'صايا', type: 'خياطة عصرية', price: 130 },
  { name: 'جيلي', type: 'خياطة عصرية', price: 140 },
  { name: 'اونصوبل', type: 'خياطة عصرية', price: 280 },
  { name: 'لباس عمل', type: 'خياطة عصرية', price: 160 },
  { name: 'وزرة', type: 'خياطة عصرية', price: 100 },
  { name: 'جاكيط', type: 'خياطة عصرية', price: 260 },

  // طرز وعقاد
  { name: 'طرز رباطي', type: 'طرز وعقاد', price: 180 },
  { name: 'طرز فاسي', type: 'طرز وعقاد', price: 200 },
  { name: 'زواق المعلم', type: 'طرز وعقاد', price: 150 },
  { name: 'سفيفة وعقاد', type: 'طرز وعقاد', price: 120 },
  { name: 'تنبات بالعقيق', type: 'طرز وعقاد', price: 220 },
  { name: 'راندة يدوية', type: 'طرز وعقاد', price: 250 },

  // تعديلات وإصلاح
  { name: 'تقصير سروال', type: 'تعديلات وإصلاح', price: 20 },
  { name: 'تقصير جلابة', type: 'تعديلات وإصلاح', price: 30 },
  { name: 'تضييق أو توسيع', type: 'تعديلات وإصلاح', price: 35 },
  { name: 'تبديل سنسلة', type: 'تعديلات وإصلاح', price: 30 },
  { name: 'تبديل بطانة', type: 'تعديلات وإصلاح', price: 80 },
  { name: 'رتق وإصلاح عام', type: 'تعديلات وإصلاح', price: 25 },

  // ستائر ومفروشات
  { name: 'طلامط عاديين متر', type: 'ستائر ومفروشات', price: 25 },
  { name: 'طلامط سبيسيال متر', type: 'ستائر ومفروشات', price: 40 },
  { name: 'خامية كبيرة', type: 'ستائر ومفروشات', price: 120 },
  { name: 'خامية صغيرة', type: 'ستائر ومفروشات', price: 70 },
  { name: 'وسادة', type: 'ستائر ومفروشات', price: 25 },
  { name: 'كوفرلي', type: 'ستائر ومفروشات', price: 150 },
]

const CATEGORIES = [
  { id: 'all', label: 'الكل' },
  { id: 'خياطة تقليدية', label: 'خياطة تقليدية' },
  { id: 'خياطة عصرية', label: 'خياطة عصرية' },
  { id: 'طرز وعقاد', label: 'طرز وعقاد' },
  { id: 'تعديلات وإصلاح', label: 'تعديلات وإصلاح' },
  { id: 'ستائر ومفروشات', label: 'ستائر ومفروشات' },
]

const ARABIC_TO_DB_TYPE: Record<string, string> = {
  'خياطة تقليدية': 'traditional',
  'خياطة عصرية': 'modern',
  'طرز وعقاد': 'embroidery',
  'تعديلات وإصلاح': 'alterations',
  'ستائر ومفروشات': 'home_decor',
}

const normalizeText = (text: string): string => {
  if (!text) return ''
  return text
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/\s+/g, ' ')
}

const ITEMS_PER_PAGE = 24

export default function ServicesClient({ services: initialServices, shopId }: ServicesClientProps) {
  const supabase = createClient()
  const [isMounted, setIsMounted] = useState(false)
  const [dbServices, setDbServices] = useState<Service[]>([])
  const [activeTab, setActiveTab] = useState('all')
  const [onlyCustom, setOnlyCustom] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [currentPage, setCurrentPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingPrice, setEditingPrice] = useState<number | string>('')
  const [savingId, setSavingId] = useState<string | null>(null)

  const [editingNameId, setEditingNameId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState<string>('')
  const [savingNameId, setSavingNameId] = useState<string | null>(null)

  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [addingIds, setAddingIds] = useState<Record<string, boolean>>({})
  const [successIds, setSuccessIds] = useState<Record<string, boolean>>({})
  const [cartCount, setCartCount] = useState(0)

  const updateCartCount = () => {
    try {
      const savedCart = localStorage.getItem('ts_caisse_cart')
      if (savedCart) {
        const items = JSON.parse(savedCart)
        const totalQty = items.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0)
        setCartCount(totalQty)
      } else {
        setCartCount(0)
      }
    } catch {
      setCartCount(0)
    }
  }

  const loadAllServices = async () => {
    try {
      const { data: customServices } = await supabase
        .from('services')
        .select('*')
        .eq('shop_id', shopId)

      const dbMap = new Map<string, Service>()
      if (customServices) {
        customServices.forEach((s) => {
          dbMap.set(`${s.name}_${s.service_type}`, s)
        })
      }

      const merged: Service[] = DEFAULT_ARTICLES.map((defItem, idx) => {
        const dbType = ARABIC_TO_DB_TYPE[defItem.type] || defItem.type
        const key = `${defItem.name}_${dbType}`
        const existing = dbMap.get(key)

        if (existing) {
          return {
            id: existing.id,
            name: existing.name,
            service_type: defItem.type,
            price: Number(existing.price),
            shop_id: shopId,
          }
        }

        return {
          id: `local-${idx}`,
          name: defItem.name,
          service_type: defItem.type,
          price: defItem.price,
          shop_id: shopId,
        }
      })

      setDbServices(merged)
    } catch (err) {
      console.error('Error fetching services:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setIsMounted(true)
    if (shopId) {
      loadAllServices()
      updateCartCount()
    }
  }, [shopId])

  useEffect(() => {
    setCurrentPage(1)
  }, [activeTab, search, onlyCustom])

  if (!isMounted || loading) {
    return (
      <div
        className="h-72 w-full flex flex-col items-center justify-center gap-3 bg-white rounded-3xl border border-slate-200/80 shadow-sm"
        dir="rtl"
      >
        <div className="w-12 h-12 rounded-2xl bg-cyan-50 border border-cyan-100 flex items-center justify-center">
          <Loader2 className="animate-spin text-cyan-600" size={24} />
        </div>
        <p className="text-sm font-semibold text-slate-600">جاري تحميل قائمة الخدمات والأسعار...</p>
      </div>
    )
  }

  const handleStartEdit = (item: Service) => {
    setEditingId(item.id)
    setEditingPrice(item.price)
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditingPrice('')
  }

  const handleSavePrice = async (item: Service) => {
    const newPriceNum = parseFloat(String(editingPrice))
    if (isNaN(newPriceNum) || newPriceNum <= 0) {
      alert('المرجو إدخال ثمن صحيح')
      return
    }

    setSavingId(item.id)
    const mappedType = ARABIC_TO_DB_TYPE[item.service_type] || item.service_type

    try {
      if (item.id.startsWith('local-')) {
        const { data, error } = await supabase
          .from('services')
          .insert({
            shop_id: shopId,
            name: item.name,
            service_type: mappedType,
            price: newPriceNum,
          })
          .select()
          .single()

        if (error) throw error
        setDbServices((prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, id: data.id, price: newPriceNum } : s))
        )
      } else {
        const { error } = await supabase
          .from('services')
          .update({ price: newPriceNum })
          .eq('id', item.id)

        if (error) throw error
        setDbServices((prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, price: newPriceNum } : s))
        )
      }

      setEditingId(null)
    } catch (err) {
      console.error(err)
      alert('وقع خطأ أثناء حفظ الثمن الجديد')
    } finally {
      setSavingId(null)
    }
  }

  const handleStartEditName = (item: Service) => {
    setEditingNameId(item.id)
    setEditingName(item.name)
  }

  const handleCancelEditName = () => {
    setEditingNameId(null)
    setEditingName('')
  }

  const handleSaveName = async (item: Service) => {
    const trimmedName = editingName.trim()
    if (!trimmedName) {
      alert('المرجو إدخال اسم صحيح للقطعة')
      return
    }

    setSavingNameId(item.id)
    const mappedType = ARABIC_TO_DB_TYPE[item.service_type] || item.service_type

    try {
      if (item.id.startsWith('local-')) {
        const { data, error } = await supabase
          .from('services')
          .insert({
            shop_id: shopId,
            name: trimmedName,
            service_type: mappedType,
            price: item.price,
          })
          .select()
          .single()

        if (error) throw error
        setDbServices((prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, id: data.id, name: trimmedName } : s))
        )
      } else {
        const { error } = await supabase
          .from('services')
          .update({ name: trimmedName })
          .eq('id', item.id)

        if (error) throw error
        setDbServices((prev) =>
          prev.map((s) => (s.id === item.id ? { ...s, name: trimmedName } : s))
        )
      }

      setEditingNameId(null)
    } catch (err) {
      console.error(err)
      alert('وقع خطأ أثناء حفظ اسم القطعة')
    } finally {
      setSavingNameId(null)
    }
  }

  const handleDeleteService = async (item: Service) => {
    if (!confirm(`هل أنت متأكد من مسح قطعة "${item.name}" (${item.service_type})؟`)) {
      return
    }

    setDeletingId(item.id)

    try {
      if (!item.id.startsWith('local-')) {
        const { error } = await supabase.from('services').delete().eq('id', item.id)

        if (error) throw error
      }

      setDbServices((prev) => prev.filter((s) => s.id !== item.id))
    } catch (err) {
      console.error('Error deleting item:', err)
      alert('وقع خطأ أثناء حذف القطعة')
    } finally {
      setDeletingId(null)
    }
  }

  const handleAddToCaisse = async (item: Service) => {
    setAddingIds((prev) => ({ ...prev, [item.id]: true }))

    try {
      let realServiceId = item.id

      if (item.id.startsWith('local-')) {
        const mappedType = ARABIC_TO_DB_TYPE[item.service_type] || item.service_type
        const { data, error } = await supabase
          .from('services')
          .insert({
            shop_id: shopId,
            name: item.name,
            service_type: mappedType,
            price: item.price,
          })
          .select()
          .single()

        if (error) throw error
        realServiceId = data.id
        setDbServices((prev) => prev.map((s) => (s.id === item.id ? { ...s, id: data.id } : s)))
      }

      const currentCartRaw = localStorage.getItem('ts_caisse_cart')
      const currentCart = currentCartRaw ? JSON.parse(currentCartRaw) : []

      const existingIndex = currentCart.findIndex(
        (cartItem: any) =>
          cartItem.service_id === realServiceId ||
          (cartItem.service_name === item.name && cartItem.process_type === item.service_type)
      )

      if (existingIndex > -1) {
        currentCart[existingIndex].quantity += 1
      } else {
        currentCart.push({
          service_id: realServiceId,
          service_name: item.name,
          quantity: 1,
          price: item.price,
          color: '',
          process_type: item.service_type,
        })
      }

      localStorage.setItem('ts_caisse_cart', JSON.stringify(currentCart))
      window.dispatchEvent(new Event('ts_cart_updated'))

      setSuccessIds((prev) => ({ ...prev, [item.id]: true }))
      updateCartCount()

      setTimeout(() => {
        setSuccessIds((prev) => ({ ...prev, [item.id]: false }))
      }, 1000)
    } catch (err) {
      console.error(err)
      alert('وقع خطأ أثناء الإضافة إلى الطلب')
    } finally {
      setAddingIds((prev) => ({ ...prev, [item.id]: false }))
    }
  }

  const getBadgeStyle = (type: string) => {
    switch (type) {
      case 'خياطة عصرية':
        return 'bg-amber-50 text-amber-700 border border-amber-200/70'
      case 'خياطة تقليدية':
        return 'bg-cyan-50 text-cyan-700 border border-cyan-200/70'
      case 'طرز وعقاد':
        return 'bg-indigo-50 text-indigo-700 border border-indigo-200/70'
      case 'تعديلات وإصلاح':
        return 'bg-rose-50 text-rose-700 border border-rose-200/70'
      default:
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
    }
  }

  const customCount = dbServices.filter((s) => !s.id.startsWith('local-')).length
  const avgPrice =
    dbServices.length > 0
      ? dbServices.reduce((sum, s) => sum + Number(s.price || 0), 0) / dbServices.length
      : 0

  const getCategoryCount = (catId: string) => {
    if (catId === 'all') return dbServices.length
    return dbServices.filter((s) => s.service_type === catId).length
  }

  const filtered = dbServices.filter((s) => {
    const matchesTab = activeTab === 'all' || s.service_type === activeTab
    const matchesSearch = normalizeText(s.name).includes(normalizeText(search))
    const matchesCustom = !onlyCustom || !s.id.startsWith('local-')
    return matchesTab && matchesSearch && matchesCustom
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedItems = search.trim()
    ? filtered
    : filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE)

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 sm:space-y-5 min-w-0" dir="rtl">
      {/* 🌊 Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-l from-slate-900 via-[#0c233a] to-[#082f49] p-4 sm:p-6 text-white shadow-xl shadow-slate-900/15 border border-amber-500/20">
        <div className="pointer-events-none absolute -top-16 -left-16 h-48 w-48 rounded-full bg-amber-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 right-10 h-44 w-44 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-cyan-200 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>إدارة الخدمات والتسعيرة • KhayatPro</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                الخدمات والأسعار
              </h1>
              <span className="inline-flex items-center gap-1 rounded-xl bg-amber-500/20 border border-amber-400/30 px-2.5 py-0.5 text-xs font-bold text-cyan-200 font-mono">
                {dbServices.length} خدمة
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              تعديل سريع للاسم والثمن، فلترة فورية حسب القسم، وإضافة مباشرة للسلة بدون تمرير طويل.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="bg-white/10 px-4 py-2.5 rounded-2xl flex items-center gap-2 border border-white/15 backdrop-blur-sm">
              <ShoppingCart size={16} className="text-amber-300" />
              <div>
                <span className="text-[10px] text-slate-300 block leading-none">السلة الفورية</span>
                <span className="text-sm font-mono font-extrabold text-white">{cartCount} قطع</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 📊 3 بطاقات إحصائيات مختصرة */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 min-w-0">
        <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/80 p-3 sm:p-4 shadow-sm">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-400" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500">إجمالي الخدمات</p>
              <p className="text-lg sm:text-2xl font-extrabold text-slate-900 font-mono mt-0.5">
                {dbServices.length}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
              <Layers size={18} />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/80 p-3 sm:p-4 shadow-sm">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500">المعدلة والمحفوظة</p>
              <p className="text-lg sm:text-2xl font-extrabold text-emerald-600 font-mono mt-0.5">
                {customCount}
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Sparkles size={18} />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/80 p-3 sm:p-4 shadow-sm">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 to-orange-400" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] sm:text-xs font-semibold text-slate-500">متوسط السعر</p>
              <p className="text-lg sm:text-2xl font-extrabold text-slate-900 font-mono mt-0.5">
                {avgPrice.toFixed(0)} <span className="text-[10px] text-slate-500">د.م</span>
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Tag size={18} />
            </div>
          </div>
        </div>
      </div>

      {/* 🔎 شريط بحث وفلاتر لاصق لتفادي السكرول */}
      <div className="sticky top-2 z-20 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 p-3 sm:p-4 shadow-md shadow-slate-900/5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1 min-w-0">
            <Search
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="اكتب اسم القطعة للوصول الفوري والتعديل (مثلاً: جاكيط، جلابة، مانطة)..."
              className="w-full pr-10 pl-9 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-cyan-500/20 text-slate-900"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyCustom((prev) => !prev)}
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                onlyCustom
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              المعدلة فقط ({customCount})
            </button>

            <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="عرض شبكي سريع"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="عرض جدول"
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* تبويبات الأقسام */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = activeTab === cat.id
            const count = getCategoryCount(cat.id)
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveTab(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-slate-900 to-[#0c3554] text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-cyan-300 hover:bg-cyan-50/40'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    active
                      ? 'bg-amber-400/20 text-cyan-200 border border-amber-400/30'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 📦 عرض المنتجات */}
      {paginatedItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500 text-xs">
          ما كاينة حتى خدمة كطابق البحث أو الفلتر المختار.
        </div>
      ) : viewMode === 'grid' ? (
        /* شبكة مدمجة وسريعة للتعديل */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {paginatedItems.map((item) => {
            const isCustom = !item.id.startsWith('local-')
            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-3.5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3 ${
                  isCustom ? 'border-cyan-200/90' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {editingNameId === item.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="px-2 py-1 text-xs border border-amber-500 rounded-lg outline-none font-bold w-full"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveName(item)}
                          disabled={savingNameId === item.id}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg shrink-0"
                        >
                          {savingNameId === item.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Save size={14} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEditName}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg shrink-0"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {item.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartEditName(item)}
                            className="p-1 text-slate-400 hover:text-cyan-600 rounded-md hover:bg-cyan-50 transition-colors shrink-0 cursor-pointer"
                            title="تعديل الاسم"
                          >
                            <Edit2 size={12} />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-lg font-bold ${getBadgeStyle(
                              item.service_type
                            )}`}
                          >
                            {item.service_type}
                          </span>
                          {isCustom && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                              معدل
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* الثمن */}
                  <div className="shrink-0">
                    {editingId === item.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={editingPrice}
                          onChange={(e) => setEditingPrice(e.target.value)}
                          className="w-16 px-2 py-1 text-center text-xs border border-amber-500 rounded-lg outline-none font-bold font-mono"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSavePrice(item)}
                          disabled={savingId === item.id}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                        >
                          {savingId === item.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Save size={14} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        className="inline-flex items-center gap-1 font-mono font-extrabold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200/70 px-2.5 py-1 rounded-xl text-xs transition-colors cursor-pointer"
                        title="تعديل الثمن"
                      >
                        <span>{item.price} د.م</span>
                        <Edit2 size={11} className="text-cyan-600" />
                      </button>
                    )}
                  </div>
                </div>

                {/* أزرار الإجراءات */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleAddToCaisse(item)}
                    disabled={addingIds[item.id]}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 font-bold text-xs py-2 px-3 rounded-xl shadow-sm transition-all active:scale-95 text-white cursor-pointer ${
                      successIds[item.id]
                        ? 'bg-emerald-600'
                        : 'bg-gradient-to-r from-slate-900 to-[#0c3554] hover:opacity-95 disabled:opacity-50'
                    }`}
                  >
                    {addingIds[item.id] ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : successIds[item.id] ? (
                      <Check size={13} />
                    ) : (
                      <Plus size={13} />
                    )}
                    <span>{successIds[item.id] ? 'تمت الإضافة' : 'إضافة للسلة'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteService(item)}
                    disabled={deletingId === item.id}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200/80 cursor-pointer"
                    title="مسح القطعة"
                  >
                    {deletingId === item.id ? (
                      <Loader2 size={14} className="animate-spin text-rose-600" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* عرض الجدول */
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-[#101714] text-slate-200 text-xs font-semibold">
                  <th className="p-3.5">الارتيكل / اللباس</th>
                  <th className="p-3.5 text-center">نوع الخدمة</th>
                  <th className="p-3.5 text-center">الثمن</th>
                  <th className="p-3.5 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedItems.map((item) => (
                  <tr key={item.id} className="hover:bg-cyan-50/30 transition-colors group">
                    <td className="p-3.5 font-bold text-slate-900">
                      {editingNameId === item.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="px-2 py-1 text-xs border border-amber-500 rounded-lg outline-none font-bold w-full max-w-[160px]"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveName(item)}
                            disabled={savingNameId === item.id}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                          >
                            {savingNameId === item.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Save size={14} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelEditName}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span>{item.name}</span>
                          <button
                            type="button"
                            onClick={() => handleStartEditName(item)}
                            className="text-slate-400 hover:text-cyan-600 transition-colors cursor-pointer"
                            title="تعديل اسم الارتيكل"
                          >
                            <Edit2 size={12} />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      <span
                        className={`inline-block text-[10px] px-2.5 py-0.5 rounded-lg font-bold ${getBadgeStyle(
                          item.service_type
                        )}`}
                      >
                        {item.service_type}
                      </span>
                    </td>
                    <td className="p-3.5 text-center font-mono font-extrabold text-cyan-700 text-sm">
                      {editingId === item.id ? (
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="number"
                            value={editingPrice}
                            onChange={(e) => setEditingPrice(e.target.value)}
                            className="w-16 px-2 py-1 text-center text-xs border border-amber-500 rounded-lg outline-none font-bold"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePrice(item)}
                            disabled={savingId === item.id}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                          >
                            {savingId === item.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Save size={14} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                          title="تعديل الثمن"
                        >
                          <span>{item.price} د.م</span>
                          <Edit2 size={12} className="text-slate-400" />
                        </button>
                      )}
                    </td>
                    <td className="p-2.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAddToCaisse(item)}
                          disabled={addingIds[item.id]}
                          className={`inline-flex items-center gap-1 font-bold text-[11px] py-1.5 px-3 rounded-xl shadow-sm transition-all active:scale-95 text-white cursor-pointer ${
                            successIds[item.id]
                              ? 'bg-emerald-600'
                              : 'bg-gradient-to-r from-slate-900 to-[#0c3554] hover:opacity-95'
                          }`}
                        >
                          {addingIds[item.id] ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : successIds[item.id] ? (
                            <Check size={12} />
                          ) : (
                            <Plus size={12} />
                          )}
                          <span>{successIds[item.id] ? 'تمت الإضافة' : 'إضافة'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteService(item)}
                          disabled={deletingId === item.id}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200/70 cursor-pointer"
                          title="مسح القطعة"
                        >
                          {deletingId === item.id ? (
                            <Loader2 size={14} className="animate-spin text-rose-600" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 📄 أزرار التنقل بين الصفحات (Pagination) */}
      {!search.trim() && totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200/80 px-4 py-3 shadow-sm">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight size={14} />
            <span>السابق</span>
          </button>

          <span className="text-xs font-bold text-slate-600 font-mono">
            صفحة {safePage} من {totalPages}
          </span>

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage === totalPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <span>التالي</span>
            <ChevronLeft size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
