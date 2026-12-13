'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { isBrowserOnline } from '@/lib/db'
import {
  Package,
  Plus,
  Minus,
  Archive,
  RotateCcw,
  AlertTriangle,
  PlusCircle,
  History,
  Check,
  Gem,
  Lock,
} from 'lucide-react'
import { usePro, ProBadge } from '@/components/providers/ProProvider'

export default function StockPage() {
  const supabase = createClient()
  const { isPro, openUpgradeModal } = usePro()

  const [loading, setLoading] = useState(true)
  const [shopId, setShopId] = useState<string | null>(null)

  // الستوك والأرشيف والحركات
  const [stockItems, setStockItems] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const [showArchived, setShowArchived] = useState(false)

  // فورم إضافة مادة جديدة
  const [newName, setNewName] = useState('')
  const [newQty, setNewQty] = useState(0)
  const [newUnit, setNewUnit] = useState('متر')
  const [newMin, setNewMin] = useState(1)

  // فورم حركة سريعة (دخول / خروج)
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [transType, setTransType] = useState<'in' | 'out'>('out')
  const [transQty, setTransQty] = useState(1)
  const [transNote, setTransNote] = useState('')

  useEffect(() => {
    const fetchShopAndData = async () => {
      setLoading(true)

      if (!isBrowserOnline()) {
        setLoading(false)
        return
      }

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          const { data: shop } = await supabase
            .from('shops')
            .select('id')
            .eq('owner_id', user.id)
            .single()

          if (shop) {
            setShopId(shop.id)
            if (isPro) {
              await loadStockAndLogs(shop.id)
            }
          }
        }
      } catch (err) {
        console.error('Error loading stock shop data:', err)
      } finally {
        setLoading(false)
      }
    }
    void fetchShopAndData()
  }, [isPro])

  const loadStockAndLogs = async (currentShopId: string) => {
    if (!isBrowserOnline()) return

    try {
      const { data: items } = await supabase
        .from('stock_items')
        .select('*')
        .eq('shop_id', currentShopId)
        .order('name', { ascending: true })

      if (items) setStockItems(items)

      const { data: logs } = await supabase
        .from('stock_transactions')
        .select('*, stock_items(name)')
        .eq('shop_id', currentShopId)
        .order('created_at', { ascending: false })
        .limit(10)

      if (logs) setTransactions(logs)
    } catch (err) {
      console.error('Error loading stock items and logs:', err)
    }
  }

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isPro) {
      openUpgradeModal('إدارة المخزون والمواد')
      return
    }
    if (!shopId || !newName.trim() || !isBrowserOnline()) return

    try {
      const { data, error } = await supabase
        .from('stock_items')
        .insert({
          shop_id: shopId,
          name: newName,
          current_quantity: newQty,
          unit: newUnit,
          min_quantity: newMin,
          is_archived: false,
        })
        .select()
        .single()

      if (!error && data) {
        if (newQty > 0) {
          await supabase.from('stock_transactions').insert({
            shop_id: shopId,
            stock_item_id: data.id,
            type: 'in',
            quantity: newQty,
            note: 'كمية افتتاحية عند الإنشاء',
          })
        }

        setNewName('')
        setNewQty(0)
        setNewMin(1)
        await loadStockAndLogs(shopId)
      }
    } catch (err) {
      console.error('Error creating stock item:', err)
    }
  }

  const handleTransactionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isPro) {
      openUpgradeModal('إدارة المخزون والمواد')
      return
    }
    if (!shopId || !selectedItemId || transQty <= 0 || !isBrowserOnline()) return

    const item = stockItems.find((i) => i.id === selectedItemId)
    if (!item) return

    let newCalculatedQty = Number(item.current_quantity)
    if (transType === 'in') {
      newCalculatedQty += Number(transQty)
    } else {
      newCalculatedQty = Math.max(0, newCalculatedQty - Number(transQty))
    }

    try {
      await supabase
        .from('stock_items')
        .update({ current_quantity: newCalculatedQty })
        .eq('id', selectedItemId)

      await supabase.from('stock_transactions').insert({
        shop_id: shopId,
        stock_item_id: selectedItemId,
        type: transType,
        quantity: transQty,
        note:
          transNote ||
          (transType === 'in' ? 'إدخال سلعة للستوك' : 'استهلاك داخلي للمحل خياطة'),
      })

      setSelectedItemId(null)
      setTransQty(1)
      setTransNote('')
      await loadStockAndLogs(shopId)
    } catch (err) {
      console.error('Error submitting stock transaction:', err)
    }
  }

  const handleToggleArchive = async (itemId: string, currentStatus: boolean) => {
    if (!shopId || !isBrowserOnline()) return

    try {
      await supabase
        .from('stock_items')
        .update({ is_archived: !currentStatus })
        .eq('id', itemId)

      await loadStockAndLogs(shopId)
    } catch (err) {
      console.error('Error toggling archive state:', err)
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-slate-400">
        جاري تحميل مستودع الستوك...
      </div>
    )
  }

  const displayedItems = stockItems.filter(
    (item) => item.is_archived === showArchived
  )

  return (
    <div className="space-y-6 text-slate-100" dir="rtl">
      {/* هيدر الصفحة */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-br from-[#090D0B] via-[#101714] to-[#082F49] border border-amber-500/25 p-5 sm:p-6 rounded-2xl shadow-lg shadow-cyan-950/20">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Package size={26} className="text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold text-white">
                مستودع الستوك والمواد
              </h2>
              <ProBadge />
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              تتبع السلع والمواد المستهلكة (التيد، جافيل، العلاقات) مع التنبيه قبل النفاد
            </p>
          </div>
        </div>

        {isPro && (
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className="flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 border border-emerald-900/60 text-amber-300 text-xs font-bold px-4 py-2 rounded-xl transition-all self-start md:self-auto"
          >
            {showArchived ? <Check size={14} /> : <Archive size={14} />}
            {showArchived ? 'عرض الستوك النشط' : 'عرض أرشيف السلع'}
          </button>
        )}
      </div>

      {/* 🔒 قفل الباقة المجانية */}
      {!isPro ? (
        <div className="rounded-3xl bg-[#090D0B]/90 border border-amber-400/30 p-6 sm:p-10 text-center shadow-2xl shadow-amber-950/20 max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/20 to-yellow-500/10 border border-amber-400/40 flex items-center justify-center mx-auto mb-4">
            <Gem size={32} className="text-amber-400" />
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white flex items-center justify-center gap-2">
            <Lock size={18} className="text-amber-400" />
            <span>إدارة المخزون خاصة بباقة Pro</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
            تحكم في استهلاك مستلزمات الخياطة والأثواب (الصابون، جافيل، المعطر، الأكياس) وتوصل بتنبيهات فورية قبل ما يتقاضى الستوك.
          </p>
          <button
            type="button"
            onClick={() => openUpgradeModal('إدارة المخزون والمواد')}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 shadow-lg transition-all"
          >
            <Gem size={16} />
            <span>افتح إدارة المخزون — باقة Pro</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* العمود الجانبي: إضافة وتحديث سريع */}
          <div className="space-y-6 lg:col-span-1">
            {/* كرت إضافة مادة جديدة */}
            <div className="bg-[#090D0B]/90 p-5 rounded-2xl border border-amber-500/20 shadow-lg">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 mb-4 border-b border-emerald-950/70 pb-2.5">
                <PlusCircle size={16} className="text-amber-400" />
                إدخال مادة جديدة للستوك
              </h3>
              <form onSubmit={handleCreateItem} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    اسم السلعة / المادة
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: ثوب مليفة، سفيفة ذهبية، عقاد..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-[#101714]/90 border border-emerald-900/60 text-white placeholder-slate-500 rounded-xl px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      الكمية الحالية
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newQty}
                      onChange={(e) => setNewQty(Number(e.target.value))}
                      className="w-full bg-[#101714]/90 border border-emerald-900/60 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      وحدة القياس
                    </label>
                    <select
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                      className="w-full bg-[#101714]/90 border border-emerald-900/60 text-white rounded-xl px-2 py-2 text-xs focus:border-amber-400 focus:outline-none"
                    >
                      <option value="متر">لتر (متر)</option>
                      <option value="Kg">كيلوغرام (Kg)</option>
                      <option value="Pièce">حبة / قطعة (Pièce)</option>
                      <option value="Sac">خنشة / كيس (Sac)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                    حد التنبيه الأدنى
                    <span className="text-[10px] text-slate-500 font-normal">
                      (يعلمك السيستيم يلا وصل ليها)
                    </span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newMin}
                    onChange={(e) => setNewMin(Number(e.target.value))}
                    className="w-full bg-[#101714]/90 border border-emerald-900/60 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow-md"
                >
                  حفظ المادة بالستوك
                </button>
              </form>
            </div>

            {/* كرت الحركات السريعة */}
            {!showArchived && stockItems.length > 0 && (
              <div className="bg-[#090D0B]/90 p-5 rounded-2xl border border-amber-500/20 shadow-lg">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5 mb-4 border-b border-emerald-950/70 pb-2.5">
                  <History size={16} className="text-amber-400" />
                  حركة ستوك سريعة
                </h3>
                <form onSubmit={handleTransactionSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      اختر المادة
                    </label>
                    <select
                      value={selectedItemId || ''}
                      onChange={(e) => setSelectedItemId(e.target.value || null)}
                      className="w-full bg-[#101714]/90 border border-emerald-900/60 text-white rounded-xl px-2 py-2 text-xs focus:border-amber-400 focus:outline-none"
                      required
                    >
                      <option value="">-- اختر مادة من المستودع --</option>
                      {stockItems
                        .filter((i) => !i.is_archived)
                        .map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name} ({i.current_quantity} {i.unit})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        نوع الحركة
                      </label>
                      <select
                        value={transType}
                        onChange={(e) =>
                          setTransType(e.target.value as 'in' | 'out')
                        }
                        className="w-full bg-[#101714]/90 border border-emerald-900/60 text-white rounded-xl px-2 py-2 text-xs focus:border-amber-400 focus:outline-none"
                      >
                        <option value="out">📤 استهلاك (خروج)</option>
                        <option value="in">📥 توريد (دخول)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        الكمية
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={transQty}
                        onChange={(e) => setTransQty(Number(e.target.value))}
                        className="w-full bg-[#101714]/90 border border-emerald-900/60 text-white rounded-xl px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      ملاحظة سريعة
                    </label>
                    <input
                      type="text"
                      placeholder="مثال: تفصيل جلابة، تم الشراء..."
                      value={transNote}
                      onChange={(e) => setTransNote(e.target.value)}
                      className="w-full bg-[#101714]/90 border border-emerald-900/60 text-white placeholder-slate-500 rounded-xl px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-slate-800 hover:bg-slate-700 border border-emerald-900/60 text-amber-300 font-bold text-xs py-2.5 rounded-xl transition-colors"
                  >
                    تأكيد وتسجيل الحركة
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* اليمين: جدول المواد والسلع */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#090D0B]/90 rounded-2xl border border-amber-500/20 shadow-lg overflow-hidden">
              <div className="p-4 border-b border-emerald-950/70 bg-[#101714]/50">
                <span className="font-bold text-sm text-white">
                  {showArchived
                    ? '📦 أرشيف السلع والمواد (غير مفعلة حالياً)'
                    : '✅ قائمة الستوك النشط والمتاح'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-[#101714]/80 text-slate-400 text-xs font-bold uppercase border-b border-emerald-950/70">
                    <tr>
                      <th className="px-6 py-4">اسم المادة</th>
                      <th className="px-6 py-4">الكمية الحالية</th>
                      <th className="px-6 py-4">الحد الأدنى</th>
                      <th className="px-6 py-4">الحالة</th>
                      <th className="px-6 py-4 text-center">التحكم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {displayedItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-6 py-8 text-center text-xs text-slate-500"
                        >
                          {showArchived
                            ? 'الأرشيف فارغ تماماً حالياً.'
                            : 'لا يوجد مواد في الستوك النشط، أضف أول مادة الآن!'}
                        </td>
                      </tr>
                    ) : (
                      displayedItems.map((item) => {
                        const isLow =
                          item.current_quantity <= item.min_quantity &&
                          !item.is_archived
                        return (
                          <tr
                            key={item.id}
                            className="hover:bg-[#101714]/40 transition-colors"
                          >
                            <td className="px-6 py-4 font-bold text-white">
                              {item.name}
                            </td>
                            <td className="px-6 py-4 text-amber-300 font-semibold">
                              {item.current_quantity} {item.unit}
                            </td>
                            <td className="px-6 py-4 text-slate-400 text-xs">
                              {item.min_quantity} {item.unit}
                            </td>

                            <td className="px-6 py-4">
                              {item.is_archived ? (
                                <span className="bg-slate-800 text-slate-400 px-2 py-0.5 rounded text-[10px] font-medium">
                                  مؤرشفة
                                </span>
                              ) : isLow ? (
                                <span className="bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 w-fit">
                                  <AlertTriangle size={11} />
                                  ضعيف جداً!
                                </span>
                              ) : (
                                <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-medium w-fit">
                                  متوفر وكافي
                                </span>
                              )}
                            </td>

                            <td className="px-6 py-4 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleArchive(item.id, item.is_archived)
                                }
                                className={`p-1.5 rounded-lg border transition-all ${
                                  item.is_archived
                                    ? 'border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10'
                                    : 'border-emerald-900/60 text-slate-400 hover:bg-slate-800'
                                }`}
                                title={
                                  item.is_archived
                                    ? 'إعادة تنشيط المادة'
                                    : 'أرشفة المادة'
                                }
                              >
                                {item.is_archived ? (
                                  <RotateCcw size={14} />
                                ) : (
                                  <Archive size={14} />
                                )}
                              </button>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* آخر حركات المستودع */}
            <div className="bg-[#090D0B]/90 rounded-2xl border border-amber-500/20 shadow-lg overflow-hidden p-5">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 mb-4 border-b border-emerald-950/70 pb-2.5">
                <History size={16} className="text-amber-400" />
                سجل آخر التحركات والعمليات بالمستودع
              </h3>
              <div className="space-y-3">
                {transactions.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-4">
                    لا توجد حركات مسجلة حالياً.
                  </p>
                ) : (
                  transactions.map((t) => (
                    <div
                      key={t.id}
                      className="flex justify-between items-center bg-[#101714]/70 p-3 rounded-xl border border-emerald-950/70 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`p-1.5 rounded-lg ${
                            t.type === 'in'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {t.type === 'in' ? (
                            <Plus size={14} />
                          ) : (
                            <Minus size={14} />
                          )}
                        </span>
                        <div>
                          <p className="font-bold text-white">
                            {t.stock_items?.name || 'مادة محذوفة'}{' '}
                            <span className="font-normal text-slate-400">
                              ({t.type === 'in' ? 'إدخال' : 'استهلاك'}{' '}
                              {t.quantity})
                            </span>
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {t.note}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(t.created_at).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}