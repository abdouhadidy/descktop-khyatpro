import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OrdersClient from './OrdersClient'

// 🚀 استخدام force-dynamic لمنع التجمد وجلب أحدث البيانات خفيفة ومباشرة
export const dynamic = 'force-dynamic'

export default async function OrdersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 1. جلب بيانات المحل واللوغو
  const { data: shop } = await supabase
    .from('shops')
    .select('id, name, phone, address, theme_color, logo_url')
    .eq('owner_id', user.id)
    .single()

  if (!shop) redirect('/login')

  // 2. جلب الطلبات مع العناصر ديالها مرتبة من الأحدث للأقدم
  const { data: orders } = await supabase
    .from('orders')
    .select(`*, order_items(*)`)
    .eq('shop_id', shop.id)
    .order('created_at', { ascending: false })

  const ordersData = orders || []

  // 📊 حساب الإحصائيات ف السيرفر لتقليل العبء والـ Lag ف المتصفح
  const inServiceCount = ordersData.filter(o => o.status === 'pending' || o.status === 'processing').length
  const readyCount = ordersData.filter(o => o.status === 'ready').length
  const deliveredCount = ordersData.filter(o => o.status === 'delivered').length

  return (
    <OrdersClient
      orders={ordersData}
      shopId={shop.id}
      shop={{
        name: shop.name,
        phone: shop.phone,
        address: shop.address,
        theme_color: shop.theme_color,
        logo_url: shop.logo_url,
      }}
      stats={{
        inService: inServiceCount,
        ready: readyCount,
        delivered: deliveredCount,
        total: ordersData.length
      }}
    />
  )
}