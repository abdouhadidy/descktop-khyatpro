import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: shop } = await supabase
    .from('shops')
    .select('id, name, phone, address, theme_color, invoice_start_number, logo_url, paper_size, footer_text, show_logo, show_phone')
    .eq('owner_id', user.id)
    .single()

  if (!shop) redirect('/login')

  return <SettingsClient shop={shop} />
}