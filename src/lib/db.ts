import Dexie, { Table } from 'dexie'

// 1. تعريف شكل الطلب المخزن محلياً
export interface OfflineOrder {
  id?: number // Auto increment ID local
  shop_id: string
  client_id?: string
  total_amount: number
  amount_paid: number
  remaining_amount: number
  status: string
  items: any[] // Order items
  created_at: string
  synced: boolean // واش تخدمت ليه مزامنة مع Supabase ولا مزال
}

// 2. إنشاء قاعدة البيانات المحلية
class KhayatProOfflineDB extends Dexie {
  offlineOrders!: Table<OfflineOrder>

  constructor() {
    super('KhayatPro_OfflineDB')
    this.version(1).stores({
      offlineOrders: '++id, shop_id, synced, created_at'
    })
  }
}

export const offlineDb = new KhayatProOfflineDB()