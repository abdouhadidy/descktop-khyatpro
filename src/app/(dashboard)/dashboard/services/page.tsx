import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ServicesClient from './ServicesClient'

export const dynamic = 'force-dynamic'

export default async function ServicesPage() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return <ServicesClient services={[]} shopId="offline-shop" />
    }

    const { data: shop } = await supabase
      .from('shops')
      .select('id')
      .eq('owner_id', user.id)
      .single()

    if (!shop) redirect('/login')

    const { data: services } = await supabase
      .from('services')
      .select('*')
      .eq('shop_id', shop.id)
      .order('created_at', { ascending: false })

    return <ServicesClient services={services || []} shopId={shop.id} />
  } catch {
    return <ServicesClient services={[]} shopId="offline-shop" />
  }
}