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
  Scissors,
  Calculator,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import InvoiceTemplate from '@/components/invoice/InvoiceTemplate'
import BarcodeOrderLookup from '@/components/caisse/BarcodeOrderLookup'
import MeasurementModal from '@/components/orders/MeasurementModal'
import { GarmentType, FabricSource, GARMENT_TYPES, getGarmentLabel } from '@/lib/tailoring'
import {
  db,
  generateLocalId,
  enqueueSync,
  isBrowserOnline,
} from '@/lib/db'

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
  { name: 'طرز رباطي', type: 'طرز وعقاد', price: 180 },
  { name: 'طرز فاسي', type: 'طرز وعقاد', price: 200 },
  { name: 'زواق المعلم', type: 'طرز وعقاد', price: 150 },
  { name: 'سفيفة وعقاد', type: 'طرز وعقاد', price: 120 },
  { name: 'تنبات بالعقيق', type: 'طرز وعقاد', price: 220 },
  { name: 'راندة يدوية', type: 'طرز وعقاد', price: 250 },
  { name: 'تقصير سروال', type: 'تعديلات وإصلاح', price: 20 },
  { name: 'تقصير جلابة', type: 'تعديلات وإصلاح', price: 30 },
  { name: 'تضييق أو توسيع', type: 'تعديلات وإصلاح', price: 35 },
  { name: 'تبديل سنسلة', type: 'تعديلات وإصلاح', price: 30 },
  { name: 'تبديل بطانة', type: 'تعديلات وإصلاح', price: 80 },
  { name: 'رتق وإصلاح عام', type: 'تعديلات وإصلاح', price: 25 },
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
  'طرز رباطي': '/photo_caisse/tarz_rbati.png',
  'طرز فاسي': '/photo_caisse/tarz_fassi.png',
  'زواق المعلم': '/photo_caisse/zouak_maalam.png',
  'سفيفة وعقاد': '/photo_caisse/sfifa_aakad.png',
  'تنبات بالعقيق': '/photo_caisse/tenbat_akik.png',
  'راندة يدوية': '/photo_caisse/randa_manual.png',
  'تقصير سروال': '/photo_caisse/shorten_pants.png',
  'تقصير جلابة': '/photo_caisse/shorten_djellaba.png',
  'تضييق أو توسيع': '/photo_caisse/alter_fit.png',
  'تبديل سنسلة': '/photo_caisse/replace_zipper.png',
  'تبديل بطانة': '/photo_caisse/replace_lining.png',
  'رتق وإصلاح عام': '/photo_caisse/general_repair.png',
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

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerCity, setCustomerCity] = useState('')
  const [isKnownCustomer, setIsKnownCustomer] = useState(false)
  const [nameSuggestions, setNameSuggestions] = useState<
    { id?: string; customer_name: string; customer_phone?: string | null; city?: string | null }[]
  >([])
  const [showNameSuggestions, setShowNameSuggestions] = useState(false)

  const [amountPaid, setAmountPaid] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [fittingDate, setFittingDate] = useState('')
  const [showMeasurementsModal, setShowMeasurementsModal] = useState(false)
  const [garmentType, setGarmentType] = useState<GarmentType>('djellaba_caftan')
  const [recalledDate, setRecalledDate] = useState<string | null>(null)
  const [latestSavedMeasurements, setLatestSavedMeasurements] = useState<Record<string, string> | null>(null)
  const [orderNotes, setOrderNotes] = useState('')
  const [measurements, setMeasurements] = useState<Record<string, string>>({})

  const [showTailoringPanel, setShowTailoringPanel] = useState(false)
  const [fabricSource, setFabricSource] = useState<FabricSource>('client')
  const [fabricMeters, setFabricMeters] = useState('')
  const [fabricColor, setFabricColor] = useState('')
  const [modelNotes, setModelNotes] = useState('')
  const [quickItem, setQuickItem] = useState<ServiceItem | null>(null)
  const [quickAgreedPrice, setQuickAgreedPrice] = useState('')

  const [showPricingBreakdown, setShowPricingBreakdown] = useState(false)
  const [fabricCost, setFabricCost] = useState('')
  const [sewingCost, setSewingCost] = useState('')
  const [embroideryCost, setEmbroideryCost] = useState('')
  const [accessoriesCost, setAccessoriesCost] = useState('')
  const [profitMargin, setProfitMargin] = useState('')

  const [shop, setShop] = useState<ShopData | null>({
    id: 'offline-shop',
    name: 'محلي',
    phone: null,
    address: null,
    theme_color: '#d97706',
    paper_size: '58mm',
  })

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
    garmentType?: string | null
    fabricSource?: string | null
    fabricMeters?: number | null
    fabricColor?: string | null
    fittingDate?: string | null
    fabricCost?: number
    sewingCost?: number
    embroideryCost?: number
    accessoriesCost?: number
    profitMargin?: number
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

    const cleanTerm = term.trim()
    try {
      if (isBrowserOnline() && shop?.id && shop.id !== 'offline-shop') {
        const { data, error } = await supabase
          .from('customers')
          .select('id, name, phone, city')
          .eq('shop_id', shop.id)
          .or(`name.ilike.%${cleanTerm}%,phone.ilike.%${cleanTerm}%`)
          .limit(10)

        if (!error && data && data.length > 0) {
          setNameSuggestions(
            data.map((d) => ({
              id: d.id,
              customer_name: d.name,
              customer_phone: d.phone,
              city: d.city,
            }))
          )
          setShowNameSuggestions(true)
          return
        }
      }

      const localCusts = await db.customers.toArray()
      const matches = localCusts
        .filter(
          (c) =>
            normalizeText(c.full_name).includes(normalizeText(cleanTerm)) ||
            (c.phone && c.phone.includes(cleanTerm))
        )
        .slice(0, 10)
        .map((c) => ({
          id: c.id,
          customer_name: c.full_name,
          customer_phone: c.phone,
          city: null,
        }))

      setNameSuggestions(matches)
      setShowNameSuggestions(matches.length > 0)
    } catch (err) {
      console.error('Error fetching customers:', err)
    }
  }

  const handleCustomerNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setCustomerName(val)
    setSelectedCustomerId(null)
    setIsKnownCustomer(false)
    fetchCustomerSuggestions(val)
  }

  const handleSelectSuggestion = async (c: {
    id?: string
    customer_name: string
    customer_phone?: string | null
    city?: string | null
  }) => {
    setSelectedCustomerId(c.id || null)
    setCustomerName(c.customer_name)
    setCustomerPhone(c.customer_phone || '')
    setCustomerCity(c.city || '')
    setIsKnownCustomer(true)
    setShowNameSuggestions(false)
    setNameSuggestions([])

    if (isBrowserOnline() && shop?.id && shop.id !== 'offline-shop') {
      try {
        const { data: savedMeas } = await supabase
          .from('customer_measurements')
          .select('*')
          .eq('shop_id', shop.id)
          .or(
            c.id
              ? `customer_id.eq.${c.id},customer_name.eq.${c.customer_name}`
              : `customer_name.eq.${c.customer_name}`
          )
          .order('measured_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (savedMeas && savedMeas.measurements) {
          setGarmentType((savedMeas.garment_type as GarmentType) || 'djellaba_caftan')
          setMeasurements(savedMeas.measurements as Record<string, string>)
          setLatestSavedMeasurements(savedMeas.measurements as Record<string, string>)
          setRecalledDate(
            new Date(savedMeas.measured_at || savedMeas.created_at).toLocaleDateString('fr-FR')
          )
        } else {
          setRecalledDate(null)
          setLatestSavedMeasurements(null)
        }
      } catch (_) {}
    }
  }

  useEffect(() => {
    const fetchServicesAndShop = async () => {
      setLoadingServices(true)
      try {
        if (!isBrowserOnline()) {
          setServices(
            DEFAULT_ARTICLES.map((d, i) => ({
              id: `def-${i}`,
              name: d.name,
              serviceType: d.type,
              price: d.price,
            }))
          )
          return
        }

        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
          setServices(
            DEFAULT_ARTICLES.map((d, i) => ({
              id: `def-${i}`,
              name: d.name,
              serviceType: d.type,
              price: d.price,
            }))
          )
          return
        }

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

  const inferGarmentType = (name: string): GarmentType => {
    if (name.includes('تكشيطة') || name.includes('عروس')) return 'takchita'
    if (name.includes('جبادور') || name.includes('قندورة') || name.includes('قميص') || name.includes('فوقية')) {
      return 'jabador_qandoura'
    }
    if (
      name.includes('كوستيم') ||
      name.includes('فيستة') ||
      name.includes('مونطو') ||
      name.includes('سروال الثوب') ||
      name.includes('قميجة') ||
      name.includes('كسوة') ||
      name.includes('صايا') ||
      name.includes('جاكيط')
    ) {
      return 'modern'
    }
    return 'djellaba_caftan'
  }

  const handleAddToCart = (service: ServiceItem) => {
    setGarmentType(inferGarmentType(service.name))
    setQuickItem(service)
    setQuickAgreedPrice('')
  }

  const handleConfirmQuickItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickItem) return

    const breakdownSum =
      (parseFloat(fabricCost) || 0) +
      (parseFloat(sewingCost) || 0) +
      (parseFloat(embroideryCost) || 0) +
      (parseFloat(accessoriesCost) || 0) +
      (parseFloat(profitMargin) || 0)

    const finalPrice = breakdownSum > 0 ? breakdownSum : parseFloat(quickAgreedPrice) || 0
    if (finalPrice <= 0) {
      alert('الرجاء إدخال الثمن المتفق عليه أو تعبئة تفصيل التكلفة.')
      return
    }

    const customCartId = `${quickItem.id}-${Date.now()}`
    setCart((prev) => [
      ...prev,
      {
        cartId: customCartId,
        service: { ...quickItem, price: finalPrice },
        quantity: 1,
        customization: { color: fabricColor.trim() || undefined },
      },
    ])
    setQuickItem(null)
    setQuickAgreedPrice('')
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
  const fabricCostNum = parseFloat(fabricCost) || 0
  const sewingCostNum = parseFloat(sewingCost) || 0
  const embroideryCostNum = parseFloat(embroideryCost) || 0
  const accessoriesCostNum = parseFloat(accessoriesCost) || 0
  const profitMarginNum = parseFloat(profitMargin) || 0
  const itemizedSum =
    fabricCostNum + sewingCostNum + embroideryCostNum + accessoriesCostNum + profitMarginNum
  const effectiveTotal = cartTotal > 0 ? cartTotal : itemizedSum

  const cartItemCount = cart.reduce((sum, i) => sum + i.quantity, 0)
  const paidNum = parseFloat(amountPaid) || 0
  const remaining = Math.max(0, effectiveTotal - paidNum)

  const handleCheckout = async () => {
    if (cart.length === 0 && itemizedSum <= 0) {
      alert('الرجاء إضافة قطعة إلى السلة أو إدخال تفصيل الثمن.')
      return
    }
    if (!customerName.trim()) {
      alert('الرجاء إدخال اسم الزبون!')
      return
    }

    const resolvedShopId = shop?.id || 'offline-shop'
    const orderId = generateLocalId('ord')
    const nowIso = new Date().toISOString()
    const resolvedCustomerId = selectedCustomerId || generateLocalId('cust')

    setIsSubmitting(true)
    try {
      if (customerName.trim() !== 'زبون عابر') {
        await db.customers.put({
          id: resolvedCustomerId,
          shop_id: resolvedShopId,
          full_name: customerName.trim(),
          phone: customerPhone.trim() || null,
          notes: customerCity.trim() || null,
          measurements: Object.values(measurements).some(Boolean) ? measurements : null,
          created_at: nowIso,
          updated_at: nowIso,
          _dirty: 1,
        })
      }

      await db.orders.put({
        id: orderId,
        shop_id: resolvedShopId,
        customer_id: resolvedCustomerId,
        garment_type: garmentType,
        status: 'pending',
        total_amount: effectiveTotal,
        paid_amount: paidNum,
        remaining_amount: remaining,
        delivery_date: deliveryDate || null,
        notes: orderNotes.trim() || customerName.trim(),
        created_at: nowIso,
        updated_at: nowIso,
        _dirty: 1,
      })

      let finalOrderId = orderId
      let finalOrderNumber = Math.floor(100 + Math.random() * 899)

      if (!isBrowserOnline() || resolvedShopId === 'offline-shop') {
        await enqueueSync('orders', 'insert', orderId, {
          id: orderId,
          shop_id: resolvedShopId,
          customer_id: resolvedCustomerId,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim() || null,
          total_amount: effectiveTotal,
          amount_paid: paidNum,
          garment_type: garmentType,
          fabric_source: fabricSource,
          fabric_meters: parseFloat(fabricMeters) || 0,
          fabric_color: fabricColor.trim() || null,
          model_notes: modelNotes.trim() || null,
          workflow_stage: 'new',
          fitting_date: fittingDate || null,
          delivery_date: deliveryDate || null,
          fabric_cost: fabricCostNum,
          sewing_cost: sewingCostNum,
          embroidery_cost: embroideryCostNum,
          accessories_cost: accessoriesCostNum,
          profit_margin: profitMarginNum,
          measurements: Object.values(measurements).some(Boolean) ? measurements : null,
          notes: orderNotes.trim() || null,
          status: 'pending',
          created_at: nowIso,
        })
      } else {
        const { data: insertedOrder, error: orderError } = await supabase
          .from('orders')
          .insert({
            shop_id: resolvedShopId,
            customer_id: resolvedCustomerId,
            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim() || null,
            total_amount: effectiveTotal,
            amount_paid: paidNum,
            garment_type: garmentType,
            fabric_source: fabricSource,
            fabric_meters: parseFloat(fabricMeters) || 0,
            fabric_color: fabricColor.trim() || null,
            model_notes: modelNotes.trim() || null,
            workflow_stage: 'new',
            fitting_date: fittingDate || null,
            delivery_date: deliveryDate || null,
            fabric_cost: fabricCostNum,
            sewing_cost: sewingCostNum,
            embroidery_cost: embroideryCostNum,
            accessories_cost: accessoriesCostNum,
            profit_margin: profitMarginNum,
            measurements: Object.values(measurements).some(Boolean) ? measurements : null,
            notes: orderNotes.trim() || null,
            status: 'pending',
          })
          .select('id, order_number')
          .single()

        if (!orderError && insertedOrder) {
          finalOrderId = insertedOrder.id
          finalOrderNumber = Number(insertedOrder.order_number) || finalOrderNumber

          const itemsToInsert =
            cart.length > 0
              ? cart.map((item) => ({
                  order_id: insertedOrder.id,
                  service_id: item.service.id.startsWith('def-') ? null : item.service.id,
                  service_name: item.service.name,
                  service_type: ARABIC_TO_DB_TYPE[item.service.serviceType] || 'traditional',
                  quantity: item.quantity,
                  price: item.service.price,
                  is_delivered: false,
                }))
              : [
                  {
                    order_id: insertedOrder.id,
                    service_id: null,
                    service_name: getGarmentLabel(garmentType),
                    service_type: 'traditional',
                    quantity: 1,
                    price: effectiveTotal,
                    is_delivered: false,
                  },
                ]

          await supabase.from('order_items').insert(itemsToInsert)

          if (paidNum > 0) {
            await supabase.from('order_payments').insert({
              shop_id: resolvedShopId,
              order_id: insertedOrder.id,
              amount: paidNum,
              payment_method: 'cash',
              note: 'عربون أولي عند تسجيل الطلبية',
            })
          }

          if (Object.values(measurements).some(Boolean)) {
            await supabase.from('customer_measurements').insert({
              shop_id: resolvedShopId,
              customer_id: resolvedCustomerId,
              customer_name: customerName.trim(),
              customer_phone: customerPhone.trim() || null,
              garment_type: garmentType,
              label: `طلبية #${insertedOrder.order_number || ''}`,
              measurements: measurements,
              notes: orderNotes.trim() || null,
              measured_at: nowIso,
            })
          }

          await db.orders.update(orderId, { _dirty: 0 })
        }
      }

      setLastOrder({
        id: finalOrderId,
        orderNumber: finalOrderNumber,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        cart:
          cart.length > 0
            ? [...cart]
            : [
                {
                  cartId: 'custom-1',
                  service: {
                    id: 'def-custom',
                    name: getGarmentLabel(garmentType),
                    serviceType: 'خياطة تقليدية',
                    price: effectiveTotal,
                  },
                  quantity: 1,
                },
              ],
        total: effectiveTotal,
        paid: paidNum,
        deliveryDate: deliveryDate || null,
        garmentType,
        fabricSource,
        fabricMeters: parseFloat(fabricMeters) || 0,
        fabricColor: fabricColor.trim() || null,
        fittingDate: fittingDate || null,
        fabricCost: fabricCostNum,
        sewingCost: sewingCostNum,
        embroideryCost: embroideryCostNum,
        accessoriesCost: accessoriesCostNum,
        profitMargin: profitMarginNum,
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
      setSelectedCustomerId(null)
      setCustomerName('')
      setCustomerPhone('')
      setCustomerCity('')
      setIsKnownCustomer(false)
      setNameSuggestions([])
      setShowNameSuggestions(false)
      setAmountPaid('')
      setDeliveryDate('')
      setFittingDate('')
      setRecalledDate(null)
      setLatestSavedMeasurements(null)
      setOrderNotes('')
      setMeasurements({})
      setFabricSource('client')
      setFabricMeters('')
      setFabricColor('')
      setModelNotes('')
      setFabricCost('')
      setSewingCost('')
      setEmbroideryCost('')
      setAccessoriesCost('')
      setProfitMargin('')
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

        <div className="flex w-full sm:w-auto sm:flex-1 flex-wrap sm:flex-nowrap items-center gap-2 max-w-xl min-w-0">
          <div className="flex-1 relative">
            <Search className={`absolute right-3 top-2.5 w-3.5 h-3.5 ${theme.textMuted}`} />
            <input
              type="text"
              placeholder="البحث في قائمة الملابس..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pr-8 pl-3 py-1.5 rounded-xl border outline-none text-xs ${theme.input} focus:border-blue-500 transition-colors`}
            />
          </div>
          {shop && <BarcodeOrderLookup shopId={shop.id} />}
        </div>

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

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_360px] overflow-hidden relative">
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
            <div className={`p-8 text-center text-xs ${theme.textMuted}`}>لا توجد نتائج مطابقة</div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-9 gap-2 sm:gap-1.5 pb-24">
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
                      <span className="text-[11px] sm:text-[10px] font-bold text-white leading-snug sm:leading-tight w-full break-words sm:truncate">
                        {service.name}
                      </span>
                      <span className="text-[8px] sm:text-[9px] font-bold text-amber-400/90 leading-none mt-0.5">
                        تحديد الثمن ✂️
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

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
                placeholder="اسم الزبون (اكتب للبحث)..."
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

          <div className={`p-3 border-t ${theme.panelBorder} space-y-2 shrink-0 pb-16 lg:pb-3 max-h-[55vh] overflow-y-auto`}>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setShowTailoringPanel(!showTailoringPanel)}
                className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  showTailoringPanel
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-[#090D0B] text-slate-300 border-emerald-950/70'
                }`}
              >
                <Scissors size={12} />
                <span>القماش والموديل</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPricingBreakdown(!showPricingBreakdown)}
                className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  showPricingBreakdown
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-[#090D0B] text-slate-300 border-emerald-950/70'
                }`}
              >
                <Calculator size={12} />
                <span>تفصيل الثمن</span>
              </button>
            </div>

            {showTailoringPanel && (
              <div className="p-2.5 rounded-xl bg-[#090D0B] border border-emerald-950/70 space-y-2 text-[11px]">
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={garmentType}
                    onChange={(e) => setGarmentType(e.target.value as GarmentType)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] ${theme.input}`}
                  >
                    {GARMENT_TYPES.map((g) => (
                      <option key={g.key} value={g.key}>
                        {g.emoji} {g.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={fabricSource}
                    onChange={(e) => setFabricSource(e.target.value as FabricSource)}
                    className={`px-2 py-1.5 rounded-lg border text-[11px] ${theme.input}`}
                  >
                    <option value="client">قماش من الزبون</option>
                    <option value="tailor">قماش من المحل</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    step="0.25"
                    placeholder="الأمتار (مثال: 3)"
                    value={fabricMeters}
                    onChange={(e) => setFabricMeters(e.target.value)}
                    className={`px-2 py-1 rounded-lg border text-[11px] ${theme.input}`}
                  />
                  <input
                    type="text"
                    placeholder="اللون (مثال: أسود / أخضر)"
                    value={fabricColor}
                    onChange={(e) => setFabricColor(e.target.value)}
                    className={`px-2 py-1 rounded-lg border text-[11px] ${theme.input}`}
                  />
                </div>
                <input
                  type="text"
                  placeholder="ملاحظات الموديل..."
                  value={modelNotes}
                  onChange={(e) => setModelNotes(e.target.value)}
                  className={`w-full px-2 py-1 rounded-lg border text-[11px] ${theme.input}`}
                />
              </div>
            )}

            {showPricingBreakdown && (
              <div className="p-2.5 rounded-xl bg-[#090D0B] border border-emerald-950/70 space-y-1.5 text-[11px]">
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    placeholder="ثمن القماش"
                    value={fabricCost}
                    onChange={(e) => setFabricCost(e.target.value)}
                    className={`px-2 py-1 rounded-lg border text-[11px] ${theme.input}`}
                  />
                  <input
                    type="number"
                    placeholder="الخياطة (Façon)"
                    value={sewingCost}
                    onChange={(e) => setSewingCost(e.target.value)}
                    className={`px-2 py-1 rounded-lg border text-[11px] ${theme.input}`}
                  />
                  <input
                    type="number"
                    placeholder="التطريز / السفيفة"
                    value={embroideryCost}
                    onChange={(e) => setEmbroideryCost(e.target.value)}
                    className={`px-2 py-1 rounded-lg border text-[11px] ${theme.input}`}
                  />
                  <input
                    type="number"
                    placeholder="الإكسسوارات"
                    value={accessoriesCost}
                    onChange={(e) => setAccessoriesCost(e.target.value)}
                    className={`px-2 py-1 rounded-lg border text-[11px] ${theme.input}`}
                  />
                </div>
                <input
                  type="number"
                  placeholder="هامش الربح (MAD)"
                  value={profitMargin}
                  onChange={(e) => setProfitMargin(e.target.value)}
                  className={`w-full px-2 py-1 rounded-lg border text-[11px] ${theme.input}`}
                />
              </div>
            )}

            <div className="flex justify-between text-xs font-bold">
              <span className={theme.textMuted}>المجموع:</span>
              <span className="text-amber-400 text-base font-mono">{effectiveTotal.toFixed(2)} د.م</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`text-[10px] font-bold ${theme.textMuted}`}>العربون / المدفوع</label>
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

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`text-[10px] font-bold ${theme.textMuted} flex items-center gap-1`}>
                  <Calendar className="w-3 h-3" /> موعد التجربة
                </label>
                <input
                  type="date"
                  value={fittingDate}
                  onChange={(e) => setFittingDate(e.target.value)}
                  className={`w-full mt-0.5 px-2 py-1 rounded border outline-none text-xs ${theme.input}`}
                />
              </div>
              <div>
                <label className={`text-[10px] font-bold ${theme.textMuted} flex items-center gap-1`}>
                  <Calendar className="w-3 h-3" /> تاريخ التسليم
                </label>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className={`w-full mt-0.5 px-2 py-1 rounded border outline-none text-xs ${theme.input}`}
                />
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={(cart.length === 0 && itemizedSum <= 0) || isSubmitting}
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black rounded-xl shadow-lg flex justify-center items-center gap-2 transition disabled:opacity-50 cursor-pointer text-xs"
            >
              <Printer className="w-4 h-4" />
              {isSubmitting ? 'جاري الحفظ...' : 'تأكيد الطلبية وطبع الوصل'}
            </button>
          </div>
        </div>
      </div>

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
                  fitting_date: lastOrder.fittingDate,
                  garment_type: lastOrder.garmentType,
                  fabric_source: lastOrder.fabricSource,
                  fabric_meters: lastOrder.fabricMeters,
                  fabric_color: lastOrder.fabricColor,
                  fabric_cost: lastOrder.fabricCost,
                  sewing_cost: lastOrder.sewingCost,
                  embroidery_cost: lastOrder.embroideryCost,
                  accessories_cost: lastOrder.accessoriesCost,
                  profit_margin: lastOrder.profitMargin,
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

      {quickItem && (
        <div
          className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          dir="rtl"
        >
          <form
            onSubmit={handleConfirmQuickItem}
            className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#090D0B] border border-amber-500/40 shadow-2xl p-5 text-slate-100 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-emerald-950/70 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                  <Scissors size={18} />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">{quickItem.name}</h3>
                  <p className="text-[11px] text-slate-400">
                    حدد مصدر القماش والثمن المتفق عليه مع الزبون
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickItem(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">مصدر القماش</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFabricSource('client')
                    setFabricCost('')
                  }}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                    fabricSource === 'client'
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-[#101714] text-slate-300 border-emerald-950/70'
                  }`}
                >
                  🧵 قماش من الزبون
                </button>
                <button
                  type="button"
                  onClick={() => setFabricSource('tailor')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                    fabricSource === 'tailor'
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-[#101714] text-slate-300 border-emerald-950/70'
                  }`}
                >
                  🏪 قماش من المحل
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">الأمتار (اختياري)</label>
                <input
                  type="number"
                  step="0.25"
                  placeholder="مثال: 3"
                  value={fabricMeters}
                  onChange={(e) => setFabricMeters(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#101714] border border-emerald-900/60 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">اللون (اختياري)</label>
                <input
                  type="text"
                  placeholder="مثال: أسود / أخضر"
                  value={fabricColor}
                  onChange={(e) => setFabricColor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#101714] border border-emerald-900/60 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[#101714] border border-emerald-950/70 p-3.5 space-y-3">
              <div>
                <label className="block text-xs font-bold text-amber-400 mb-1">
                  الثمن الإجمالي المتفق عليه (د.م / MAD) *
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  placeholder="مثال: 350"
                  value={itemizedSum > 0 ? String(itemizedSum) : quickAgreedPrice}
                  onChange={(e) => {
                    setFabricCost('')
                    setSewingCost('')
                    setEmbroideryCost('')
                    setAccessoriesCost('')
                    setProfitMargin('')
                    setQuickAgreedPrice(e.target.value)
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090D0B] border border-amber-500/40 text-base font-mono font-black text-white text-center focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="text-[11px] text-slate-400 font-bold">
                أو فصّل الثمن (اختياري):
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {fabricSource === 'tailor' && (
                  <input
                    type="number"
                    placeholder="ثمن القماش"
                    value={fabricCost}
                    onChange={(e) => setFabricCost(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#090D0B] border border-emerald-900/60 text-white"
                  />
                )}
                <input
                  type="number"
                  placeholder="الخياطة (Façon)"
                  value={sewingCost}
                  onChange={(e) => setSewingCost(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#090D0B] border border-emerald-900/60 text-white"
                />
                <input
                  type="number"
                  placeholder="التطريز / السفيفة"
                  value={embroideryCost}
                  onChange={(e) => setEmbroideryCost(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#090D0B] border border-emerald-900/60 text-white"
                />
                <input
                  type="number"
                  placeholder="الإكسسوارات"
                  value={accessoriesCost}
                  onChange={(e) => setAccessoriesCost(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#090D0B] border border-emerald-900/60 text-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowMeasurementsModal(true)}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Ruler size={15} />
              <span>
                {Object.values(measurements).some(Boolean)
                  ? '✓ المقاسات مدخلة — اضغط للتعديل'
                  : 'إدخال / نسخ مقاسات الزبون'}
              </span>
            </button>

            <button
              type="submit"
              className="w-full py-3 rounded-xl font-black text-sm text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <Plus size={16} />
              <span>إضافة للطلبية</span>
            </button>
          </form>
        </div>
      )}

      <MeasurementModal
        isOpen={showMeasurementsModal}
        onClose={() => setShowMeasurementsModal(false)}
        garmentType={garmentType}
        onGarmentTypeChange={setGarmentType}
        measurements={measurements}
        onMeasurementsChange={setMeasurements}
        measurementNotes={orderNotes}
        onMeasurementNotesChange={setOrderNotes}
        recalledDate={recalledDate}
        hasLatestToCopy={Boolean(latestSavedMeasurements)}
        onCopyLatest={() => {
          if (latestSavedMeasurements) {
            setMeasurements({ ...latestSavedMeasurements })
          }
        }}
      />
    </div>
  )
}