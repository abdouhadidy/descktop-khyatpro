'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  Layers,
  Printer,
  Plus,
  Minus,
  ArrowRight,
  Sun,
  Moon,
  Phone,
  User,
  X,
  ChevronUp,
  ChevronDown,
  Zap,
  ShoppingBag,
  Grid,
  CheckCircle2,
  Calendar,
  Ruler,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import InvoiceTemplate from '@/components/invoice/InvoiceTemplate'
import BarcodeOrderLookup from '@/components/caisse/BarcodeOrderLookup'

interface ServiceItem {
  id: string
  name: string
  serviceType: string
  price: number
}

interface CartItem {
  cartId: string
  service: ServiceItem
  quantity: number
  customization?: { color?: string }
}

interface ShopData {
  id: string
  name: string
  phone: string | null
  address: string | null
  theme_color: string
  logo_url?: string | null
  paper_size?: '58mm' | '80mm'
  footer_text?: string | null
  show_logo?: boolean
  show_phone?: boolean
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

const DB_TO_ARABIC_TYPE: Record<string, string> = {
  traditional: 'خياطة تقليدية',
  modern: 'خياطة عصرية',
  embroidery: 'طرز وعقاد',
  alterations: 'تعديلات وإصلاح',
  home_decor: 'ستائر ومفروشات',
}

const ARABIC_TO_DB_TYPE: Record<string, string> = {
  'خياطة تقليدية': 'traditional',
  'خياطة عصرية': 'modern',
  'طرز وعقاد': 'embroidery',
  'تعديلات وإصلاح': 'alterations',
  'ستائر ومفروشات': 'home_decor',
}

const ARTICLE_IMAGES: Record<string, string> = {
  'بيل نسائي': '/photo_caisse/womens_shirt.png',
  'طلامط عاديين متر': '/photo_caisse/regular_fabric_meter.png',
  'طلامط سبيسيال متر': '/photo_caisse/special_fabric_meter.png',
  'غطاء مانطة': '/photo_caisse/coat_cover.png',
  'بيل صماطي': '/photo_caisse/summer_shirt.png',
  'بيل سماطي': '/photo_caisse/summer_shirt.png',
  بيل: '/photo_caisse/shirt.png',
  بول: '/photo_caisse/shirt.png',
  'بول صمط': '/photo_caisse/summer_shirt.png',
  فوقية: '/photo_caisse/vest.png',
  قميص: '/photo_caisse/dress_shirt.png',
  'فوطة كبيرة': '/photo_caisse/large_towel.png',
  ليزار: '/photo_caisse/pants.png',
  'مانطة صغيرة': '/photo_caisse/small_coat.png',
  'مانطة عادية': '/photo_caisse/regular_coat.png',
  'مانطة كبيرة': '/photo_caisse/large_coat.png',
  'لحاف متر': '/photo_caisse/blanket_meter.png',
  تكشيطة: '/photo_caisse/skirt.png',
  'بنوار رجالي': '/photo_caisse/mens_apron.png',
  'بنوار نسائي': '/photo_caisse/womens_apron.png',
  'جبادور-2': '/photo_caisse/djellaba_2.png',
  'جلابة رجال': '/photo_caisse/mens_djellaba.png',
  'شال كاب': '/photo_caisse/cap_shawl.png',
  شورت: '/photo_caisse/shorts.png',
  'شربيل / صندالة': '/photo_caisse/sandal_shoe.png',
  صندالة: '/photo_caisse/sandal_shoe.png',
  'صاك جلد': '/photo_caisse/leather_bag.png',
  'صاك عادي': '/photo_caisse/regular_bag.png',
  كاسكيط: '/photo_caisse/cap.png',
  'لباس عروس': '/photo_caisse/wedding_dress.png',
  سبرديلة: '/photo_caisse/slippers.png',
  حذاء: '/photo_caisse/shoes.png',
  بنتوفة: '/photo_caisse/pantofle.png',
  وزرة: '/photo_caisse/apron.png',
  مونطو: '/photo_caisse/suit.png',
  'لباس عمل': '/photo_caisse/work_clothes.png',
  كوستيم: '/photo_caisse/costume.png',
  'كسوة طويلة': '/photo_caisse/long_dress.png',
  كرافطا: '/photo_caisse/tie.png',
  قوبية: '/photo_caisse/hat.png',
  فيستة: '/photo_caisse/dress.png',
  عباية: '/photo_caisse/abaya.png',
  صايا: '/photo_caisse/skirt.png',
  سيرفيت: '/photo_caisse/napkin.png',
  'سروال صرفيط': '/photo_caisse/silk_pants.png',
  'سروال دجين': '/photo_caisse/jeans.png',
  'سروال الثوب': '/photo_caisse/traditional_pants.png',
  زيف: '/photo_caisse/zif.png',
  جيلي: '/photo_caisse/jelly.png',
  'جلابة نساء': '/photo_caisse/womens_djellaba.png',
  'جلابة صوف': '/photo_caisse/wool_djellaba.png',
  'جبادور سلهام': '/photo_caisse/djellaba_silham.png',
  'جاكيط جين': '/photo_caisse/denim_jacket.png',
  جاكيط: '/photo_caisse/jacket.png',
  تركو: '/photo_caisse/turko.png',
  'بدلة رياطية': '/photo_caisse/sports_suit.png',
  اونصوبل: '/photo_caisse/ensemble.png',
  'حذاء صغير': '/photo_caisse/small_shoes.png',
  قفطان: '/photo_caisse/kaftan.png',
  'جاكيط كوير': '/photo_caisse/leather_jacket.png',
  جبادور: '/photo_caisse/djellaba_2.png',
  'خامية صغيرة': '/photo_caisse/small_blanket.png',
  'خامية كبيرة': '/photo_caisse/large_blanket.png',
  خمار: '/photo_caisse/headscarf.png',
  دودون: '/photo_caisse/duvet.png',
  'زربية متر': '/photo_caisse/carpet_meter.png',
  'سروال قندريسي': '/photo_caisse/traditional_pants.png',
  شال: '/photo_caisse/shawl.png',
  'فوطة صغيرة': '/photo_caisse/small_towel.png',
  قميجة: '/photo_caisse/shirt.png',
  كوفرلي: '/photo_caisse/coverlet.png',
  'موكيت متر': '/photo_caisse/carpet_meter.png',
  'وسادة النوم': '/photo_caisse/pillow.png',
  وسادة: '/photo_caisse/pillow.png',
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

const getArticleImage = (name: string): string => {
  if (!name) return '/images/placeholder.png'
  const cleanName = normalizeText(name)
  for (const [key, path] of Object.entries(ARTICLE_IMAGES)) {
    const cleanKey = normalizeText(key)
    if (cleanName === cleanKey || cleanName.includes(cleanKey) || cleanKey.includes(cleanName)) {
      return path
    }
  }
  return '/images/placeholder.png'
}

export default function CaissePage() {
  const router = useRouter()
  const supabase = createClient()

  const [mounted, setMounted] = useState(false)
  const [services, setServices] = useState<ServiceItem[]>([])
  const [loadingServices, setLoadingServices] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('خياطة تقليدية')
  const [searchQuery, setSearchQuery] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [activeTab, setActiveTab] = useState<'items' | 'cart'>('items')

  const [currentTime, setCurrentTime] = useState<Date>(new Date())

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [isKnownCustomer, setIsKnownCustomer] = useState(false)
  const [nameSuggestions, setNameSuggestions] = useState<
    { customer_name: string; customer_phone?: string | null }[]
  >([])
  const [showNameSuggestions, setShowNameSuggestions] = useState(false)

  const [amountPaid, setAmountPaid] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [showMeasurementsModal, setShowMeasurementsModal] = useState(false)
  const [orderNotes, setOrderNotes] = useState('')
  const [measurements, setMeasurements] = useState({
    length: '',
    shoulders: '',
    sleeves: '',
    chest: '',
    waist: '',
    hips: '',
    neck_hood: '',
    fabric_note: '',
  })

  const [shop, setShop] = useState<ShopData | null>(null)

  const [isDarkMode, setIsDarkMode] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const [lastOrder, setLastOrder] = useState<{
    id: string
    orderNumber: number
    customerName: string
    customerPhone: string
    cart: CartItem[]
    total: number
    paid: number
    deliveryDate: string | null
    measurements?: Record<string, string> | null
    notes?: string | null
    date: string
  } | null>(null)

  const cartContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const fetchCustomerSuggestions = async (term: string) => {
    if (!term || term.trim().length === 0) {
      setNameSuggestions([])
      setShowNameSuggestions(false)
      return
    }

    try {
      const cleanTerm = term.trim()
      let query = supabase
        .from('customer_summary_view')
        .select('customer_name, customer_phone')
        .or(`customer_name.ilike.%${cleanTerm}%,customer_phone.ilike.%${cleanTerm}%`)
        .limit(10)

      if (shop?.id) {
        query = query.eq('shop_id', shop.id)
      }

      const { data, error } = await query

      if (!error && data) {
        setNameSuggestions(data)
        setShowNameSuggestions(data.length > 0)
      }
    } catch (err) {
      console.error('Error fetching customers from view:', err)
    }
  }

  const handleCustomerNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setCustomerName(val)
    setIsKnownCustomer(false)
    fetchCustomerSuggestions(val)
  }

  const handleSelectSuggestion = (c: {
    customer_name: string
    customer_phone?: string | null
  }) => {
    setCustomerName(c.customer_name)
    setCustomerPhone(c.customer_phone || '')
    setIsKnownCustomer(true)
    setShowNameSuggestions(false)
    setNameSuggestions([])
  }

  useEffect(() => {
    const fetchServicesAndShop = async () => {
      setLoadingServices(true)
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) return

        const { data: shopData } = await supabase
          .from('shops')
          .select('*')
          .eq('owner_id', user.id)
          .single()

        if (shopData) {
          setShop(shopData)

          const { data: customServices } = await supabase
            .from('services')
            .select('*')
            .eq('shop_id', shopData.id)

          const dbMap = new Map<string, any>()
          if (customServices) {
            customServices.forEach((s) => {
              const arabicType = DB_TO_ARABIC_TYPE[s.service_type] || s.service_type
              dbMap.set(`${s.name}_${arabicType}`, s)
            })
          }

          const merged: ServiceItem[] = DEFAULT_ARTICLES.map((defItem, idx) => {
            const key = `${defItem.name}_${defItem.type}`
            const existing = dbMap.get(key)

            if (existing) {
              return {
                id: existing.id,
                name: existing.name,
                serviceType: defItem.type,
                price: Number(existing.price),
              }
            }

            return {
              id: `def-${idx}`,
              name: defItem.name,
              serviceType: defItem.type,
              price: defItem.price,
            }
          })

          setServices(merged)
        } else {
          setServices(
            DEFAULT_ARTICLES.map((d, i) => ({
              id: `def-${i}`,
              name: d.name,
              serviceType: d.type,
              price: d.price,
            }))
          )
        }
      } catch (err) {
        console.error('Error fetching Supabase services:', err)
        setServices(
          DEFAULT_ARTICLES.map((d, i) => ({
            id: `def-${i}`,
            name: d.name,
            serviceType: d.type,
            price: d.price,
          }))
        )
      } finally {
        setLoadingServices(false)
      }
    }

    fetchServicesAndShop()
  }, [])

  const scrollCart = (direction: 'up' | 'down') => {
    if (cartContainerRef.current) {
      const scrollAmount = 150
      cartContainerRef.current.scrollBy({
        top: direction === 'up' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      })
    }
  }

  const handleAddToCart = (service: ServiceItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.cartId === service.id)
      if (existing) {
        return prev.map((i) =>
          i.cartId === service.id ? { ...i, quantity: i.quantity + 1 } : i
        )
      }
      return [...prev, { cartId: service.id, service, quantity: 1 }]
    })
  }

  const updateQuantity = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.cartId === cartId) {
            const newQty = item.quantity + delta
            return newQty > 0 ? { ...item, quantity: newQty } : null
          }
          return item
        })
        .filter(Boolean) as CartItem[]
    )
  }

  const removeFromCart = (cartId: string) => {
    setCart((prev) => prev.filter((i) => i.cartId !== cartId))
  }

  const cartTotal = cart.reduce((sum, i) => sum + i.service.price * i.quantity, 0)
  const cartItemCount = cart.reduce((sum, i) => sum + i.quantity, 0)
  const paidNum = parseFloat(amountPaid) || 0
  const remaining = Math.max(0, cartTotal - paidNum)

  const handleCheckout = async () => {
    if (cart.length === 0) return
    if (!customerName.trim()) {
      alert('الرجاء إدخال اسم الزبون!')
      return
    }
    if (!shop?.id) {
      alert('تعذر العثور على بيانات المحل!')
      return
    }

    setIsSubmitting(true)
    try {
      const { data: insertedOrder, error: orderError } = await supabase
        .from('orders')
        .insert({
          shop_id: shop.id,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim() || null,
          total_amount: cartTotal,
          amount_paid: paidNum,
          delivery_date: deliveryDate || null,
          measurements: Object.values(measurements).some(Boolean) ? measurements : null,
          notes: orderNotes.trim() || null,
          status: 'pending',
        })
        .select('id, order_number')
        .single()

      if (orderError || !insertedOrder) {
        console.error('Error inserting order:', orderError)
        alert(`❌ وقع خطأ أثناء حفظ الطلبية: ${orderError?.message || 'حاول مرة أخرى'}`)
        return
      }

      const itemsToInsert = cart.map((item) => ({
        order_id: insertedOrder.id,
        service_id: item.service.id.startsWith('def-') ? null : item.service.id,
        service_name: item.service.name,
        service_type: ARABIC_TO_DB_TYPE[item.service.serviceType] || 'traditional',
        quantity: item.quantity,
        price: item.service.price,
        is_delivered: false,
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsToInsert)

      if (itemsError) {
        console.error('Error inserting order_items:', itemsError)
      }

      setLastOrder({
        id: insertedOrder.id,
        orderNumber: Number(insertedOrder.order_number) || 100,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        cart: [...cart],
        total: cartTotal,
        paid: paidNum,
        deliveryDate: deliveryDate || null,
        measurements: Object.values(measurements).some(Boolean) ? { ...measurements } : null,
        notes: orderNotes.trim() || null,
        date: new Date().toLocaleDateString('fr-FR', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }),
      })

      setShowReceipt(true)
      setCart([])
      setCustomerName('')
      setCustomerPhone('')
      setIsKnownCustomer(false)
      setNameSuggestions([])
      setShowNameSuggestions(false)
      setAmountPaid('')
      setDeliveryDate('')
      setOrderNotes('')
      setMeasurements({ length: '', shoulders: '', sleeves: '', chest: '', waist: '', hips: '', neck_hood: '', fabric_note: '' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const categories = ['خياطة تقليدية', 'خياطة عصرية', 'طرز وعقاد', 'تعديلات وإصلاح', 'ستائر ومفروشات']

  const filteredServices = services.filter((s) => {
    const matchesCategory = !selectedCategory || s.serviceType === selectedCategory
    const matchesSearch = normalizeText(s.name).includes(normalizeText(searchQuery))
    return matchesCategory && matchesSearch
  })

  const theme = isDarkMode
    ? {
        bg: 'bg-[#090D0B]',
        panel: 'bg-[#101714]',
        panelBorder: 'border-emerald-950/70',
        card: 'bg-[#101714]/90 hover:bg-slate-800/90',
        cardBorder: 'border-emerald-950/70 hover:border-blue-500/80',
        text: 'text-white',
        textMuted: 'text-slate-400',
        input: 'bg-slate-800 border-emerald-900/60 text-white placeholder-slate-500',
      }
    : {
        bg: 'bg-gray-100',
        panel: 'bg-white',
        panelBorder: 'border-gray-200',
        card: 'bg-white hover:bg-gray-50',
        cardBorder: 'border-gray-200 hover:border-blue-500',
        text: 'text-gray-900',
        textMuted: 'text-gray-400',
        input: 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400',
      }

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden font-sans ${theme.bg} ${theme.text} flex flex-col w-full max-w-full`}
      dir="rtl"
    >
      <style>{`
        ::-webkit-scrollbar {
          width: 6px !important;
          height: 6px !important;
        }
        ::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.6) !important;
        }
        ::-webkit-scrollbar-thumb {
          background: #3b82f6 !important;
          border-radius: 6px !important;
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          #caisse-invoice-print-area, #caisse-invoice-print-area * {
            visibility: visible !important;
          }
          #caisse-invoice-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>

      {/* Top Header Bar */}
      <header
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b ${theme.panelBorder} ${theme.panel} shrink-0`}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.back()}
            className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-xl border ${theme.panelBorder} ${theme.textMuted} hover:text-blue-400 transition cursor-pointer`}
          >
            <ArrowRight size={14} />
            <span className="hidden sm:inline">لوحة التحكم</span>
          </button>

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`p-1.5 rounded-xl border ${theme.panelBorder} transition cursor-pointer hover:bg-slate-800`}
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-gray-600" />
            )}
          </button>

          <div
            className={`hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-xl border ${theme.panelBorder} ${theme.panel}`}
          >
            <span
              className="text-xs font-mono font-bold tracking-wider text-blue-400"
              suppressHydrationWarning
            >
              {mounted
                ? currentTime.toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                : '--:--:--'}
            </span>
          </div>
        </div>

        {/* Search Field + Barcode Order Lookup */}
        <div className="flex flex-1 items-center gap-2 max-w-xl min-w-[160px]">
          <div className="flex-1 relative">
            <Search className={`absolute right-3 top-2.5 w-3.5 h-3.5 ${theme.textMuted}`} />
            <input
              type="text"
              placeholder="البحث فـ الملابس..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pr-8 pl-3 py-1.5 rounded-xl border outline-none text-xs ${theme.input} focus:border-blue-500 transition-colors`}
            />
          </div>
          {shop && <BarcodeOrderLookup shopId={shop.id} />}
        </div>

        {/* Desktop Categories */}
        <div className="hidden md:flex items-center gap-1 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                  : `${theme.card} border ${theme.cardBorder} ${theme.textMuted} hover:text-blue-400`
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      {/* Mobile Navigation Tabs */}
      <div className="lg:hidden flex border-b border-emerald-950/70 bg-[#101714] shrink-0">
        <button
          onClick={() => setActiveTab('items')}
          className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'items'
              ? 'border-blue-500 text-blue-400 bg-slate-800/40'
              : 'border-transparent text-slate-400'
          }`}
        >
          <Grid size={14} /> الملابس
        </button>
        <button
          onClick={() => setActiveTab('cart')}
          className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition relative ${
            activeTab === 'cart'
              ? 'border-blue-500 text-blue-400 bg-slate-800/40'
              : 'border-transparent text-slate-400'
          }`}
        >
          <ShoppingBag size={14} /> الطلبية
          {cartItemCount > 0 && (
            <span className="bg-blue-600 text-white text-[9px] font-mono px-1.5 py-0.2 rounded-full">
              {cartItemCount}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Horizontal Category Bar */}
      <div className="md:hidden flex items-center gap-1.5 px-3 py-2 border-b border-emerald-950/70 overflow-x-auto bg-[#101714]/60 no-scrollbar shrink-0">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 ${
              selectedCategory === cat
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-800 text-slate-400 border border-emerald-900/60'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_360px] overflow-hidden relative">
        {/* Ultra-Compact 5-per-row Mobile Articles Grid */}
        <div
          className={`overflow-y-auto p-1.5 sm:p-2.5 flex-1 scroll-smooth ${
            activeTab === 'items' ? 'block' : 'hidden lg:block'
          }`}
          dir="rtl"
        >
          {loadingServices ? (
            <div className={`p-8 text-center text-xs ${theme.textMuted}`}>
              جاري تحميل الخدمات...
            </div>
          ) : filteredServices.length === 0 ? (
            <div className={`p-8 text-center text-xs ${theme.textMuted}`}>ماكاينش نتائج</div>
          ) : (
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-9 gap-1 sm:gap-1.5 pb-24">
              {filteredServices.map((service) => {
                const imageUrl = getArticleImage(service.name)

                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => handleAddToCart(service)}
                    className={`group flex flex-col rounded-lg border transition-all duration-150 active:scale-95 overflow-hidden cursor-pointer shadow-sm hover:shadow-blue-500/20 ${theme.cardBorder} ${theme.card}`}
                  >
                    <div className="relative w-full aspect-square overflow-hidden">
                      <img
                        src={imageUrl}
                        alt={service.name}
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                        onError={(e) => {
                          const target = e.target as HTMLElement
                          target.style.display = 'none'
                        }}
                      />
                    </div>

                    <div className="w-full bg-[#101714]/95 border-t border-blue-500/30 py-0.5 px-1 text-center flex flex-col items-center justify-center">
                      <span className="text-[9px] sm:text-[10px] font-bold text-white leading-tight w-full truncate">
                        {service.name}
                      </span>
                      <span className="text-[8px] sm:text-[9px] font-bold text-amber-400 font-mono leading-none mt-0.5">
                        {service.price} DH
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {/* Mobile Cart Floating Action */}
          {cartItemCount > 0 && activeTab === 'items' && (
            <div className="lg:hidden fixed bottom-4 left-4 right-4 z-40">
              <button
                onClick={() => setActiveTab('cart')}
                className="w-full py-3 bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-blue-900/50 flex items-center justify-between px-4"
              >
                <div className="flex items-center gap-2">
                  <ShoppingBag size={18} />
                  <span className="text-xs">عرض الطلبية ({cartItemCount})</span>
                </div>
                <span className="text-sm font-mono">{cartTotal.toFixed(2)} د.م</span>
              </button>
            </div>
          )}
        </div>

        {/* Left Cart Panel */}
        <div
          className={`border-r ${theme.panelBorder} ${theme.panel} flex flex-col h-full overflow-hidden ${
            activeTab === 'cart' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className={`p-3 border-b ${theme.panelBorder} space-y-2 shrink-0`}>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-xs text-blue-400">الطلبية الحالية</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollCart('up')}
                  className="w-7 h-7 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow flex items-center justify-center active:scale-90 transition cursor-pointer"
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCart('down')}
                  className="w-7 h-7 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow flex items-center justify-center active:scale-90 transition cursor-pointer"
                >
                  <ChevronDown size={16} />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCustomerName('زبون عابر')
                setCustomerPhone('')
                setIsKnownCustomer(false)
                setNameSuggestions([])
                setShowNameSuggestions(false)
              }}
              className="w-full py-1 px-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border border-amber-500/30 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1 cursor-pointer"
            >
              <Zap size={12} /> زبون عابر
            </button>

            <div className="relative">
              <User className={`absolute right-3 top-2 w-3.5 h-3.5 ${theme.textMuted}`} />
              <input
                type="text"
                placeholder="اسم الزبون (اكتب حرف للبحث)..."
                value={customerName}
                onChange={handleCustomerNameChange}
                onFocus={() => {
                  if (customerName.trim().length > 0) {
                    fetchCustomerSuggestions(customerName)
                  }
                }}
                className={`w-full pr-8 pl-3 py-1.5 rounded-lg border outline-none text-xs ${theme.input}`}
              />

              {showNameSuggestions && nameSuggestions.length > 0 && (
                <div
                  className={`absolute top-full right-0 left-0 mt-1 rounded-xl border shadow-2xl z-50 max-h-48 overflow-y-auto ${theme.panel} ${theme.panelBorder}`}
                >
                  {nameSuggestions.map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelectSuggestion(c)}
                      className={`w-full text-right px-3 py-2 text-xs hover:bg-blue-600/30 border-b last:border-none ${theme.panelBorder} flex justify-between items-center cursor-pointer`}
                    >
                      <span className="font-bold text-white">{c.customer_name}</span>
                      <span className="text-[10px] text-amber-400 font-mono">
                        {c.customer_phone || 'بدون هاتف'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <Phone className={`absolute right-3 top-2 w-3.5 h-3.5 ${theme.textMuted}`} />
              <input
                type="tel"
                placeholder="الهاتف (اختياري)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className={`w-full pr-8 pl-3 py-1.5 rounded-lg border outline-none text-xs ${theme.input}`}
              />
              {isKnownCustomer && (
                <span className="absolute left-2 top-1.5 text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-500/20">
                  <CheckCircle2 size={10} /> زبون معروف
                </span>
              )}
            </div>
          </div>

          <div ref={cartContainerRef} className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
            {cart.length === 0 ? (
              <div
                className={`h-full flex flex-col items-center justify-center gap-2 text-xs ${theme.textMuted}`}
              >
                <Layers className="w-8 h-8 stroke-1 opacity-40" />
                <p>السلة فارغة، انقر على الملابس لإضافتها</p>
              </div>
            ) : (
              cart.map((c) => (
                <div
                  key={c.cartId}
                  className={`p-2 rounded-lg border flex items-center justify-between ${theme.card} ${theme.cardBorder}`}
                >
                  <div>
                    <p className="text-xs font-bold text-slate-100">{c.service.name}</p>
                    <p className="text-[10px] text-amber-400 font-mono font-bold">
                      {c.service.price * c.quantity} د.م
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(c.cartId, -1)}
                      className={`p-1 rounded ${theme.cardBorder} border cursor-pointer hover:bg-slate-700`}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold w-4 text-center">{c.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(c.cartId, 1)}
                      className={`p-1 rounded ${theme.cardBorder} border cursor-pointer hover:bg-slate-700`}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(c.cartId)}
                      className="p-1 text-rose-500 hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className={`p-3 border-t ${theme.panelBorder} space-y-2 shrink-0 pb-16 lg:pb-3`}>
            <div className="flex justify-between text-xs font-bold">
              <span className={theme.textMuted}>المجموع:</span>
              <span className="text-blue-400 text-base font-mono">{cartTotal.toFixed(2)} د.م</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`text-[10px] font-bold ${theme.textMuted}`}>المدفوع</label>
                <input
                  type="number"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder="0.00"
                  className={`w-full mt-0.5 px-2 py-1 rounded border outline-none text-xs ${theme.input}`}
                />
              </div>
              <div>
                <label className={`text-[10px] font-bold ${theme.textMuted}`}>الباقي</label>
                <div
                  className={`w-full mt-0.5 px-2 py-1 rounded border text-xs font-bold font-mono text-rose-500 ${theme.cardBorder}`}
                >
                  {remaining.toFixed(2)} د.م
                </div>
              </div>
            </div>

            <div>
              <label className={`text-[10px] font-bold ${theme.textMuted} flex items-center gap-1`}>
                <Calendar className="w-3 h-3" /> موعد التسليم (اختياري)
              </label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className={`w-full mt-0.5 px-2 py-1 rounded border outline-none text-xs ${theme.input}`}
              />
            </div>

            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || isSubmitting}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg flex justify-center items-center gap-2 transition disabled:opacity-50 cursor-pointer text-xs"
            >
              <Printer className="w-4 h-4" />
              {isSubmitting ? 'جاري الحفظ...' : 'تأكيد وحفظ الطلب وطبع الفاتورة'}
            </button>
          </div>
        </div>
      </div>

      {/* POPUP الطباعة الديناميكي المربوط بـ InvoiceTemplate */}
      {showReceipt && lastOrder && shop && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          dir="rtl"
        >
          <div className="bg-white text-black rounded-2xl w-auto max-w-sm shadow-2xl overflow-hidden flex flex-col items-center border border-gray-200">
            <div id="caisse-invoice-print-area" className="p-3 bg-white">
              <InvoiceTemplate
                order={{
                  id: lastOrder.id,
                  order_number: lastOrder.orderNumber,
                  customer_name: lastOrder.customerName,
                  customer_phone: lastOrder.customerPhone,
                  total_amount: lastOrder.total,
                  amount_paid: lastOrder.paid,
                  remaining_amount: lastOrder.total - lastOrder.paid,
                  status: 'pending',
                  created_at: new Date().toISOString(),
                  delivery_date: lastOrder.deliveryDate,
                  measurements: lastOrder.measurements,
                  notes: lastOrder.notes,
                  order_items: lastOrder.cart.map((item, idx) => ({
                    id: `item-${idx}`,
                    service_name: item.service.name,
                    quantity: item.quantity,
                    price: item.service.price,
                  })),
                }}
                shop={shop}
                paperSize={shop.paper_size || '58mm'}
                digital={false}
              />
            </div>

            <div className="flex gap-2 p-3 bg-gray-50 w-full border-t justify-center">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 bg-blue-600 text-white text-xs rounded-xl font-bold shadow hover:bg-blue-700 transition"
              >
                طباعة الفاتورة
              </button>
              <button
                onClick={() => setShowReceipt(false)}
                className="px-4 py-2 bg-gray-200 text-gray-800 text-xs rounded-xl font-bold hover:bg-gray-300 transition"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {showMeasurementsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" dir="rtl">
          <div className="w-full max-w-lg rounded-3xl bg-[#090D0B] border border-amber-500/30 p-5 text-slate-100 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-emerald-950/70 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Ruler size={18} className="text-amber-400" />
                <h3 className="font-bold text-sm text-white">القياسات المغربية وملاحظات الفصالة (سم)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMeasurementsModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {[
                { key: 'length', label: 'الطول الكلي' },
                { key: 'shoulders', label: 'الكتاف' },
                { key: 'sleeves', label: 'الكمام' },
                { key: 'chest', label: 'الصدر' },
                { key: 'waist', label: 'الحزام / الخصر' },
                { key: 'hips', label: 'الورك / الإيفازي' },
                { key: 'neck_hood', label: 'القب / الكول' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-slate-400 mb-1 font-medium">{field.label}</label>
                  <input
                    type="text"
                    placeholder="مثال: 140"
                    value={(measurements as any)[field.key]}
                    onChange={(e) =>
                      setMeasurements((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full rounded-xl bg-[#101714] border border-emerald-900/60 px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              ))}
              <div className="col-span-2 sm:col-span-2">
                <label className="block text-slate-400 mb-1 font-medium">نوع الثوب / السفيفة</label>
                <input
                  type="text"
                  placeholder="مثال: مليفة كحلة + سفيفة رقيقة"
                  value={measurements.fabric_note}
                  onChange={(e) =>
                    setMeasurements((prev) => ({ ...prev, fabric_note: e.target.value }))
                  }
                  className="w-full rounded-xl bg-[#101714] border border-emerald-900/60 px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs text-slate-400 mb-1 font-medium">ملاحظات إضافية للمعلم</label>
              <textarea
                rows={2}
                placeholder="مثال: فتحة فالجناب، جياب مخفيين، بروفة يوم الخميس..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                className="w-full rounded-xl bg-[#101714] border border-emerald-900/60 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMeasurementsModal(false)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 text-white text-xs font-bold shadow-lg"
              >
                حفظ القياسات
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
