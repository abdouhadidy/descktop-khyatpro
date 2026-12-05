'use client'

import { useState } from 'react'
import { Loader2, CheckCircle, XCircle, Eye, Store, Clock, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface PaymentRequest {
  id: string
  plan_type: string
  payment_method: string
  receipt_image_url: string | null
  status: string
  created_at: string
  admin_note: string | null
  shops: {
    id: string
    name: string
    phone: string | null
    owner_id: string
  }
}

interface Stats {
  totalShops: number
  activeSubscriptions: number
  pendingRequests: number
}

const planLabels: Record<string, string> = {
  monthly: 'شهرية — 120 د.م',
  yearly: 'سنوية — 990 د.م',
  lifetime: 'مدى الحياة — 1990 د.م',
}

const methodLabels: Record<string, string> = {
  cash_direct: 'كاش مباشر',
  cash_plus: 'Cash Plus',
  wafacash: 'Wafacash',
  bank_transfer: 'تحويل بنكي',
}

export default function AdminClient({
  paymentRequests,
  stats,
}: {
  paymentRequests: PaymentRequest[]
  stats: Stats
}) {
  const router = useRouter()
  const supabase = createClient()

  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [filter, setFilter] = useState('pending')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [rejectNote, setRejectNote] = useState<Record<string, string>>({})

  const filtered = paymentRequests.filter(r =>
    filter === 'all' ? true : r.status === filter
  )

  const handleApprove = async (req: PaymentRequest) => {
    setLoadingId(req.id)
    try {
      await supabase
        .from('payment_requests')
        .update({ status: 'approved' })
        .eq('id', req.id)

      router.refresh()
    } finally {
      setLoadingId(null)
    }
  }

  const handleReject = async (req: PaymentRequest) => {
    setLoadingId(req.id)
    try {
      await supabase
        .from('payment_requests')
        .update({
          status: 'rejected',
          admin_note: rejectNote[req.id] || 'مرفوض',
        })
        .eq('id', req.id)

      // إرجاع الاشتراك لـ trial
      await supabase
        .from('subscriptions')
        .update({ status: 'trial' })
        .eq('shop_id', req.shops.id)

      router.refresh()
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'إجمالي المحلات الخياطة', value: stats.totalShops, icon: Store, color: 'text-blue-600 bg-blue-50' },
          { label: 'اشتراكات نشطة', value: stats.activeSubscriptions, icon: CheckCircle, color: 'text-green-600 bg-green-50' },
          { label: 'طلبات انتظار', value: stats.pendingRequests, icon: Clock, color: 'text-amber-600 bg-amber-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center mb-3`}>
              <stat.icon size={20} />
            </div>
            <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
            <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {[
          { key: 'pending', label: '⏳ انتظار' },
          { key: 'approved', label: '✅ مقبول' },
          { key: 'rejected', label: '❌ مرفوض' },
          { key: 'all', label: 'الكل' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`text-xs font-medium px-4 py-2 rounded-full border transition-all ${
              filter === f.key
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Requests List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <p className="text-gray-400 text-sm">لا توجد طلبات</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(req => (
            <div key={req.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5">
                {/* Shop Info */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-bold">
                      {req.shops?.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{req.shops?.name}</p>
                      <p className="text-xs text-gray-400">{req.shops?.phone}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${
                    req.status === 'approved' ? 'bg-green-50 text-green-600 border-green-200' :
                    req.status === 'rejected' ? 'bg-red-50 text-red-600 border-red-200' :
                    'bg-amber-50 text-amber-600 border-amber-200'
                  }`}>
                    {req.status === 'approved' ? '✅ مقبول' :
                     req.status === 'rejected' ? '❌ مرفوض' : '⏳ انتظار'}
                  </span>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-1">الباقة</p>
                    <p className="font-semibold text-gray-900">{planLabels[req.plan_type]}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-1">طريقة الدفع</p>
                    <p className="font-semibold text-gray-900">{methodLabels[req.payment_method]}</p>
                  </div>
                </div>

                {/* Receipt */}
                {req.receipt_image_url && (
                  <button
                    onClick={() => setPreviewUrl(req.receipt_image_url)}
                    className="flex items-center gap-2 text-xs text-blue-600 font-medium hover:text-blue-700 mb-4"
                  >
                    <Eye size={14} />
                    عرض صورة الوصل
                  </button>
                )}

                {req.status === 'pending' && (
                  <>
                    {/* Reject Note */}
                    <input
                      type="text"
                      placeholder="ملاحظة الرفض (اختياري)..."
                      value={rejectNote[req.id] || ''}
                      onChange={e => setRejectNote(p => ({ ...p, [req.id]: e.target.value }))}
                      className="input-base mb-3 text-xs"
                    />

                    {/* Actions */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleApprove(req)}
                        disabled={loadingId === req.id}
                        className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white text-sm font-medium py-2.5 rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50"
                      >
                        {loadingId === req.id
                          ? <Loader2 size={16} className="animate-spin" />
                          : <CheckCircle size={16} />
                        }
                        تفعيل الاشتراك
                      </button>
                      <button
                        onClick={() => handleReject(req)}
                        disabled={loadingId === req.id}
                        className="flex-1 flex items-center justify-center gap-2 bg-red-50 text-red-600 text-sm font-medium py-2.5 rounded-xl hover:bg-red-100 transition-colors disabled:opacity-50 border border-red-200"
                      >
                        <XCircle size={16} />
                        رفض
                      </button>
                    </div>
                  </>
                )}

                {req.admin_note && (
                  <p className="text-xs text-gray-500 mt-2">
                    ملاحظة: {req.admin_note}
                  </p>
                )}

                <p className="text-xs text-gray-400 mt-3">
                  {new Date(req.created_at).toLocaleString('ar-MA')}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Receipt Preview Modal */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div className="relative max-w-lg w-full">
            <img
              src={previewUrl}
              alt="وصل الدفع"
              className="w-full rounded-2xl shadow-2xl"
            />
            <button
              onClick={() => setPreviewUrl(null)}
              className="absolute top-3 left-3 bg-white rounded-full w-8 h-8 flex items-center justify-center text-gray-600 shadow"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  )
}