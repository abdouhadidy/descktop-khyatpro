import { createClient } from '@/lib/supabase/server'
import AdminClient from './AdminClient'

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  // جلب كل طلبات الدفع مع بيانات المحل
  const { data: paymentRequests } = await supabase
    .from('payment_requests')
    .select(`
      *,
      shops (
        id,
        name,
        phone,
        owner_id
      )
    `)
    .order('created_at', { ascending: false })

  // إحصائيات
  const { count: totalShops } = await supabase
    .from('shops')
    .select('*', { count: 'exact', head: true })

  const { count: activeSubscriptions } = await supabase
    .from('subscriptions')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'active')

  const { count: pendingRequests } = await supabase
    .from('payment_requests')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending')

  return (
    <AdminClient
      paymentRequests={paymentRequests || []}
      stats={{
        totalShops: totalShops || 0,
        activeSubscriptions: activeSubscriptions || 0,
        pendingRequests: pendingRequests || 0,
      }}
    />
  )
}