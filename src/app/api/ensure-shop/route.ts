import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'Missing Supabase server configuration' },
        { status: 500 }
      )
    }

    const supabaseAdmin = createAdminClient(supabaseUrl, serviceRoleKey)

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'غير مسجل' }, { status: 401 })
    }

    // تحقق إذا عندو shop مسبقاً
    const { data: existingShop } = await supabaseAdmin
      .from('shops')
      .select('id')
      .eq('owner_id', user.id)
      .single()

    if (existingShop) {
      return NextResponse.json({ success: true, shopId: existingShop.id, alreadyExists: true })
    }

    const { shopName, phone } = await req.json()

    const { data: shop, error: shopError } = await supabaseAdmin
      .from('shops')
      .insert({
        name: shopName || 'محلي',
        phone: phone || null,
        owner_id: user.id,
        theme_color: '#d97706',
      })
      .select('id')
      .single()

    if (shopError) {
      return NextResponse.json({ error: shopError.message }, { status: 400 })
    }

    const { error: subError } = await supabaseAdmin
      .from('subscriptions')
      .insert({
        shop_id: shop.id,
        status: 'trial',
        plan_type: null,
        start_date: new Date().toISOString(),
        end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      })

    if (subError) {
      return NextResponse.json({ error: subError.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, shopId: shop.id })

  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
