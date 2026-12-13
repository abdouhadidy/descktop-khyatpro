import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SubscriptionClient from './SubscriptionClient'

export const dynamic = 'force-dynamic'

export default async function SubscriptionPage() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return (
        <SubscriptionClient
          shop={{ id: 'offline-shop', name: 'محلي' }}
          subscription={null}
          paymentRequests={[]}
        />
      )
    }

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
  } catch {
    return (
      <SubscriptionClient
        shop={{ id: 'offline-shop', name: 'محلي' }}
        subscription={null}
        paymentRequests={[]}
      />
    )
  }
}
```[cite: 16]

---

### L-khatwa jaya
Wash b9at lik `settings/page.tsx` awla chi `Client` component akhor (bhal `OrdersClient.tsx` awla `ServicesClient.tsx`) bach nkamlo?