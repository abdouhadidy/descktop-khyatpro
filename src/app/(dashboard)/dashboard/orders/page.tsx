import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OrdersClient from './OrdersClient'

export const dynamic = 'force-dynamic'

export default async function OrdersPage() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return (
        <OrdersClient
          orders={[]}
          shopId="offline-shop"
          shop={{
            name: 'محلي',
            phone: null,
            address: null,
            theme_color: '#d97706',
            logo_url: null,
          }}
          stats={{
            inService: 0,
            ready: 0,
            delivered: 0,
            total: 0,
          }}
        />
      )
    }

    const { data: shop } = await supabase
      .from('shops')
      .select('id, name, phone, address, theme_color, logo_url')
      .eq('owner_id', user.id)
      .single()

    if (!shop) redirect('/login')

    const { data: orders } = await supabase
      .from('orders')
      .select(`*, order_items(*)`)
      .eq('shop_id', shop.id)
      .order('created_at', { ascending: false })

    const ordersData = orders || []
    const inServiceCount = ordersData.filter(
      (o) => o.status === 'pending' || o.status === 'processing'
    ).length
    const readyCount = ordersData.filter((o) => o.status === 'ready').length
    const deliveredCount = ordersData.filter((o) => o.status === 'delivered').length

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
          total: ordersData.length,
        }}
      />
    )
  } catch {
    return (
      <OrdersClient
        orders={[]}
        shopId="offline-shop"
        shop={{
          name: 'محلي',
          phone: null,
          address: null,
          theme_color: '#d97706',
          logo_url: null,
        }}
        stats={{
          inService: 0,
          ready: 0,
          delivered: 0,
          total: 0,
        }}
      />
    )
  }
}