import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SubscriptionClient from './SubscriptionClient'

export default async function SubscriptionPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: shop } = await supabase
    .from('shops')
    .select('id, name')
    .eq('owner_id', user.id)
    .single()

  if (!shop) redirect('/login')

  // maybeSingle() بدل single() باش ما يطلعش خطأ إلا كان المحل جديد وماعندوش صف اشتراك بعد
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('shop_id', shop.id)
    .maybeSingle()

  const { data: paymentRequests } = await supabase
    .from('payment_requests')
    .select('*')
    .eq('shop_id', shop.id)
    .order('created_at', { ascending: false })
    .limit(5)

  return (
    <SubscriptionClient
      shop={shop}
      subscription={subscription}
      paymentRequests={paymentRequests || []}
    />
  )
}