import Dexie, { type Table } from 'dexie'
import { createClient } from '@/lib/supabase/client'

export type SyncEntity = 'customers' | 'orders' | 'payments'
export type SyncAction = 'insert' | 'update' | 'delete'
export type SyncStatus = 'pending' | 'synced' | 'error'

export interface LocalCustomer {
  id: string
  shop_id: string
  full_name: string
  phone?: string | null
  notes?: string | null
  measurements?: Record<string, unknown> | null
  created_at: string
  updated_at: string
  _dirty?: number
}

export interface LocalOrder {
  id: string
  shop_id: string
  customer_id: string
  order_number?: string | null
  garment_type?: string | null
  status: string
  total_amount: number
  paid_amount: number
  remaining_amount: number
  delivery_date?: string | null
  notes?: string | null
  created_at: string
  updated_at: string
  _dirty?: number
}

export interface LocalPayment {
  id: string
  shop_id: string
  order_id: string
  customer_id?: string | null
  amount: number
  method?: string | null
  notes?: string | null
  created_at: string
  _dirty?: number
}

export interface SyncQueueItem {
  id?: number
  entity: SyncEntity
  action: SyncAction
  recordId: string
  payload: Record<string, unknown>
  status: SyncStatus
  attempts: number
  lastError?: string | null
  createdAt: string
  updatedAt: string
}

class KhayatProOfflineDB extends Dexie {
  customers!: Table<LocalCustomer, string>
  orders!: Table<LocalOrder, string>
  payments!: Table<LocalPayment, string>
  syncQueue!: Table<SyncQueueItem, number>

  constructor() {
    super('KhayatProOfflineDB')
    this.version(1).stores({
      customers: 'id, shop_id, full_name, phone, updated_at, _dirty',
      orders: 'id, shop_id, customer_id, status, delivery_date, updated_at, _dirty',
      payments: 'id, shop_id, order_id, customer_id, created_at, _dirty',
      syncQueue: '++id, entity, action, recordId, status, createdAt',
    })
  }
}

export const db = new KhayatProOfflineDB()

export function generateLocalId(prefix = 'loc'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true
  return navigator.onLine
}

export async function enqueueSync(
  entity: SyncEntity,
  action: SyncAction,
  recordId: string,
  payload: Record<string, unknown>
): Promise<void> {
  const now = new Date().toISOString()
  await db.syncQueue.add({
    entity,
    action,
    recordId,
    payload,
    status: 'pending',
    attempts: 0,
    lastError: null,
    createdAt: now,
    updatedAt: now,
  })
}

export async function getPendingSyncCount(): Promise<number> {
  return db.syncQueue.where('status').equals('pending').count()
}

async function pushItemToSupabase(item: SyncQueueItem): Promise<void> {
  const supabase = createClient()
  const tableName = item.entity

  if (item.action === 'insert' || item.action === 'update') {
    const cleanPayload = { ...item.payload }
    delete cleanPayload._dirty

    const { error } = await supabase
      .from(tableName)
      .upsert(cleanPayload, { onConflict: 'id' })

    if (error) {
      throw new Error(error.message)
    }

    if (tableName === 'customers') {
      await db.customers.update(item.recordId, { _dirty: 0 })
    } else if (tableName === 'orders') {
      await db.orders.update(item.recordId, { _dirty: 0 })
    } else if (tableName === 'payments') {
      await db.payments.update(item.recordId, { _dirty: 0 })
    }
    return
  }

  if (item.action === 'delete') {
    const { error } = await supabase
      .from(tableName)
      .delete()
      .eq('id', item.recordId)

    if (error) {
      throw new Error(error.message)
    }
  }
}

export interface SyncRunResult {
  syncedCount: number
  failedCount: number
  remainingPending: number
}

let isSyncRunning = false

export async function flushSyncQueue(): Promise<SyncRunResult> {
  if (isSyncRunning) {
    return {
      syncedCount: 0,
      failedCount: 0,
      remainingPending: await getPendingSyncCount(),
    }
  }

  if (!isBrowserOnline()) {
    return {
      syncedCount: 0,
      failedCount: 0,
      remainingPending: await getPendingSyncCount(),
    }
  }

  isSyncRunning = true
  let syncedCount = 0
  let failedCount = 0

  try {
    const pendingItems = await db.syncQueue
      .where('status')
      .equals('pending')
      .sortBy('id')

    for (const item of pendingItems) {
      if (!item.id) continue
      if (!isBrowserOnline()) break

      try {
        await pushItemToSupabase(item)
        await db.syncQueue.delete(item.id)
        syncedCount += 1
      } catch (err) {
        failedCount += 1
        const message = err instanceof Error ? err.message : 'Sync failed'
        await db.syncQueue.update(item.id, {
          attempts: (item.attempts || 0) + 1,
          lastError: message,
          updatedAt: new Date().toISOString(),
        })
      }
    }
  } finally {
    isSyncRunning = false
  }

  const remainingPending = await getPendingSyncCount()
  return { syncedCount, failedCount, remainingPending }
}

export async function saveCustomerOffline(
  input: Omit<LocalCustomer, 'id' | 'created_at' | 'updated_at' | '_dirty'> & {
    id?: string
    created_at?: string
  }
): Promise<LocalCustomer> {
  const now = new Date().toISOString()
  const id = input.id || generateLocalId('cust')
  const isEdit = Boolean(input.id)
  const existing = isEdit ? await db.customers.get(id) : undefined

  const record: LocalCustomer = {
    ...input,
    id,
    created_at: existing?.created_at || input.created_at || now,
    updated_at: now,
    _dirty: 1,
  }

  await db.customers.put(record)
  await enqueueSync('customers', existing ? 'update' : 'insert', id, record)

  if (isBrowserOnline()) {
    void flushSyncQueue()
  }

  return record
}

export async function saveOrderOffline(
  input: Omit<LocalOrder, 'id' | 'created_at' | 'updated_at' | '_dirty'> & {
    id?: string
    created_at?: string
  }
): Promise<LocalOrder> {
  const now = new Date().toISOString()
  const id = input.id || generateLocalId('ord')
  const existing = input.id ? await db.orders.get(id) : undefined

  const record: LocalOrder = {
    ...input,
    id,
    created_at: existing?.created_at || input.created_at || now,
    updated_at: now,
    _dirty: 1,
  }

  await db.orders.put(record)
  await enqueueSync('orders', existing ? 'update' : 'insert', id, record)

  if (isBrowserOnline()) {
    void flushSyncQueue()
  }

  return record
}

export async function addPaymentAndUpdateOrderOffline(paymentInput: {
  id?: string
  shop_id: string
  order_id: string
  customer_id?: string | null
  amount: number
  method?: string | null
  notes?: string | null
}): Promise<{ payment: LocalPayment; order: LocalOrder | null }> {
  const now = new Date().toISOString()
  const paymentId = paymentInput.id || generateLocalId('pay')

  const payment: LocalPayment = {
    id: paymentId,
    shop_id: paymentInput.shop_id,
    order_id: paymentInput.order_id,
    customer_id: paymentInput.customer_id ?? null,
    amount: paymentInput.amount,
    method: paymentInput.method ?? 'cash',
    notes: paymentInput.notes ?? null,
    created_at: now,
    _dirty: 1,
  }

  let updatedOrder: LocalOrder | null = null

  await db.transaction('rw', db.payments, db.orders, db.syncQueue, async () => {
    await db.payments.put(payment)

    const order = await db.orders.get(paymentInput.order_id)
    if (order) {
      const nextPaid = Number(order.paid_amount || 0) + Number(paymentInput.amount || 0)
      const nextRemaining = Math.max(0, Number(order.total_amount || 0) - nextPaid)
      updatedOrder = {
        ...order,
        paid_amount: nextPaid,
        remaining_amount: nextRemaining,
        updated_at: now,
        _dirty: 1,
      }
      await db.orders.put(updatedOrder)
      await db.syncQueue.add({
        entity: 'orders',
        action: 'update',
        recordId: updatedOrder.id,
        payload: updatedOrder as unknown as Record<string, unknown>,
        status: 'pending',
        attempts: 0,
        lastError: null,
        createdAt: now,
        updatedAt: now,
      })
    }

    await db.syncQueue.add({
      entity: 'payments',
      action: 'insert',
      recordId: payment.id,
      payload: payment as unknown as Record<string, unknown>,
      status: 'pending',
      attempts: 0,
      lastError: null,
      createdAt: now,
      updatedAt: now,
    })
  })

  if (isBrowserOnline()) {
    void flushSyncQueue()
  }

  return { payment, order: updatedOrder }
}

export async function pullInitialDataFromSupabase(shopId: string): Promise<void> {
  if (!shopId || !isBrowserOnline()) return
  const supabase = createClient()

  try {
    const [custRes, ordRes, payRes] = await Promise.all([
      supabase.from('customers').select('*').eq('shop_id', shopId),
      supabase.from('orders').select('*').eq('shop_id', shopId),
      supabase.from('payments').select('*').eq('shop_id', shopId),
    ])

    if (custRes.data && custRes.data.length > 0) {
      const rows: LocalCustomer[] = custRes.data.map((r: Record<string, unknown>) => ({
        ...(r as unknown as LocalCustomer),
        _dirty: 0,
      }))
      await db.customers.bulkPut(rows)
    }

    if (ordRes.data && ordRes.data.length > 0) {
      const rows: LocalOrder[] = ordRes.data.map((r: Record<string, unknown>) => ({
        ...(r as unknown as LocalOrder),
        _dirty: 0,
      }))
      await db.orders.bulkPut(rows)
    }

    if (payRes.data && payRes.data.length > 0) {
      const rows: LocalPayment[] = payRes.data.map((r: Record<string, unknown>) => ({
        ...(r as unknown as LocalPayment),
        _dirty: 0,
      }))
      await db.payments.bulkPut(rows)
    }
  } catch (_) {
    // في حالة انقطاع الشبكة نكتفي بالبيانات المحلية الموجودة في Dexie
  }
}