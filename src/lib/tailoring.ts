export type GarmentType =
  | 'djellaba_caftan'
  | 'jabador_qandoura'
  | 'takchita'
  | 'modern'

export type WorkflowStage =
  | 'new'
  | 'cutting'
  | 'sewing'
  | 'embroidery'
  | 'fitting'
  | 'alterations'
  | 'ready'
  | 'delivered'

export type FabricSource = 'client' | 'tailor'

export interface MeasurementFieldDef {
  key: string
  label: string
  placeholder?: string
  group?: string
}

export const GARMENT_TYPES: { key: GarmentType; label: string; emoji: string }[] = [
  { key: 'djellaba_caftan', label: 'جلابة / قفطان', emoji: '👘' },
  { key: 'jabador_qandoura', label: 'جابادور / قندورة', emoji: '🧥' },
  { key: 'takchita', label: 'تكشيطة', emoji: '👑' },
  { key: 'modern', label: 'خياطة عصرية', emoji: '✂️' },
]

export const MEASUREMENT_FIELDS_BY_GARMENT: Record<GarmentType, MeasurementFieldDef[]> = {
  djellaba_caftan: [
    { key: 'length', label: 'الطول الكامل', placeholder: '140' },
    { key: 'shoulders', label: 'الكتف', placeholder: '42' },
    { key: 'chest', label: 'الصدر', placeholder: '28' },
    { key: 'waist', label: 'الخصر', placeholder: '25' },
    { key: 'hips', label: 'الحوض', placeholder: '31' },
    { key: 'sleeve_length', label: 'طول الكم', placeholder: '60' },
    { key: 'sleeve_width', label: 'عرض الكم', placeholder: '16' },
    { key: 'pocket_pants_length', label: 'طول الجيب / السروال', placeholder: '98' },
  ],
  jabador_qandoura: [
    { key: 'length', label: 'الطول', placeholder: '132' },
    { key: 'shoulders', label: 'الكتف', placeholder: '44' },
    { key: 'chest', label: 'الصدر', placeholder: '29' },
    { key: 'sleeves', label: 'الكم', placeholder: '61' },
    { key: 'neck', label: 'الرقبة', placeholder: '40' },
  ],
  takchita: [
    { key: 'under_length', label: 'الطول (التحتاني)', placeholder: '142', group: 'القفطان التحتاني' },
    { key: 'under_shoulders', label: 'الكتف (التحتاني)', placeholder: '41', group: 'القفطان التحتاني' },
    { key: 'under_chest', label: 'الصدر (التحتاني)', placeholder: '27', group: 'القفطان التحتاني' },
    { key: 'under_waist', label: 'الخصر (التحتاني)', placeholder: '24', group: 'القفطان التحتاني' },
    { key: 'under_hips', label: 'الحوض (التحتاني)', placeholder: '30', group: 'القفطان التحتاني' },
    { key: 'under_sleeves', label: 'طول الكم (التحتاني)', placeholder: '58', group: 'القفطان التحتاني' },
    { key: 'over_length', label: 'الطول (الفوقاني)', placeholder: '148', group: 'القفطان الفوقاني' },
    { key: 'over_shoulders', label: 'الكتف (الفوقاني)', placeholder: '42', group: 'القفطان الفوقاني' },
    { key: 'over_chest', label: 'الصدر (الفوقاني)', placeholder: '28', group: 'القفطان الفوقاني' },
    { key: 'over_sleeves', label: 'طول الكم (الفوقاني)', placeholder: '60', group: 'القفطان الفوقاني' },
    { key: 'over_sleeve_width', label: 'عرض الكم (الفوقاني)', placeholder: '18', group: 'القفطان الفوقاني' },
    { key: 'belt_length', label: 'طول الحزام', placeholder: '85', group: 'الحزام (المضمة)' },
    { key: 'belt_width', label: 'عرض الحزام', placeholder: '8', group: 'الحزام (المضمة)' },
  ],
  modern: [
    { key: 'length', label: 'الطول', placeholder: '105' },
    { key: 'shoulders', label: 'الكتف', placeholder: '43' },
    { key: 'chest', label: 'الصدر', placeholder: '52' },
    { key: 'waist', label: 'الخصر', placeholder: '44' },
    { key: 'hips', label: 'الحوض', placeholder: '54' },
    { key: 'sleeves', label: 'طول الكم', placeholder: '62' },
  ],
}

export const ALL_MEASUREMENT_LABELS: Record<string, string> = {
  length: 'الطول',
  shoulders: 'الكتف',
  chest: 'الصدر',
  waist: 'الخصر',
  hips: 'الحوض',
  sleeves: 'الكم',
  sleeve_length: 'طول الكم',
  sleeve_width: 'عرض الكم',
  pocket_pants_length: 'طول الجيب/السروال',
  neck: 'الرقبة',
  under_length: 'طول التحتاني',
  under_shoulders: 'كتف التحتاني',
  under_chest: 'صدر التحتاني',
  under_waist: 'خصر التحتاني',
  under_hips: 'حوض التحتاني',
  under_sleeves: 'كم التحتاني',
  over_length: 'طول الفوقاني',
  over_shoulders: 'كتف الفوقاني',
  over_chest: 'صدر الفوقاني',
  over_sleeves: 'كم الفوقاني',
  over_sleeve_width: 'عرض كم الفوقاني',
  belt_length: 'طول الحزام',
  belt_width: 'عرض الحزام',
  quarter_chest: 'ربع الصدر',
  quarter_waist: 'ربع الحزام',
  quarter_hips: 'ربع الورك',
  armhole: 'التركيز',
  neck_hood: 'القب/الكول',
  slit_hem: 'الفتحات',
  fabric_note: 'ملاحظة الثوب',
}

export const WORKFLOW_STAGES: {
  key: WorkflowStage
  label: string
  emoji: string
  color: string
  legacyStatus: 'pending' | 'processing' | 'ready' | 'delivered'
}[] = [
  { key: 'new', label: 'جديد', emoji: '📥', color: 'bg-sky-500/15 text-sky-300 border-sky-500/30', legacyStatus: 'pending' },
  { key: 'cutting', label: 'القص', emoji: '✂️', color: 'bg-amber-500/15 text-amber-300 border-amber-500/30', legacyStatus: 'processing' },
  { key: 'sewing', label: 'الخياطة', emoji: '🪡', color: 'bg-orange-500/15 text-orange-300 border-orange-500/30', legacyStatus: 'processing' },
  { key: 'embroidery', label: 'التطريز / الصنعة', emoji: '🧵', color: 'bg-purple-500/15 text-purple-300 border-purple-500/30', legacyStatus: 'processing' },
  { key: 'fitting', label: 'التجربة', emoji: '👗', color: 'bg-pink-500/15 text-pink-300 border-pink-500/30', legacyStatus: 'processing' },
  { key: 'alterations', label: 'تعديلات', emoji: '🔧', color: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30', legacyStatus: 'processing' },
  { key: 'ready', label: 'جاهز', emoji: '✨', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', legacyStatus: 'ready' },
  { key: 'delivered', label: 'تسلّم', emoji: '✅', color: 'bg-slate-800/80 text-slate-300 border-emerald-900/60', legacyStatus: 'delivered' },
]

export const PAYMENT_METHODS: { key: 'cash' | 'bank_transfer' | 'cash_plus' | 'wafacash'; label: string }[] = [
  { key: 'cash', label: 'نقداً (Espèces)' },
  { key: 'bank_transfer', label: 'تحويل بنكي' },
  { key: 'cash_plus', label: 'Cash Plus' },
  { key: 'wafacash', label: 'Wafacash' },
]

export function getGarmentLabel(type?: string | null): string {
  return GARMENT_TYPES.find((g) => g.key === type)?.label || 'جلابة / قفطان'
}

export function getStageMeta(stage?: string | null) {
  return WORKFLOW_STAGES.find((s) => s.key === stage) || WORKFLOW_STAGES[0]
}

export function getDeadlineStatus(
  deliveryDate?: string | null,
  workflowStage?: string | null,
  legacyStatus?: string | null
): { state: 'overdue' | 'due_soon' | 'ok' | 'none'; daysDiff: number | null; label: string } {
  if (!deliveryDate || workflowStage === 'delivered' || legacyStatus === 'delivered') {
    return { state: 'none', daysDiff: null, label: '' }
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(deliveryDate)
  target.setHours(0, 0, 0, 0)
  if (isNaN(target.getTime())) return { state: 'none', daysDiff: null, label: '' }

  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) {
    return { state: 'overdue', daysDiff: diffDays, label: `متأخرة بـ ${Math.abs(diffDays)} يوم` }
  }
  if (diffDays === 0) {
    return { state: 'due_soon', daysDiff: 0, label: 'التسليم اليوم!' }
  }
  if (diffDays <= 2) {
    return { state: 'due_soon', daysDiff: diffDays, label: `باقي ${diffDays} ${diffDays === 1 ? 'يوم' : 'أيام'}` }
  }
  return { state: 'ok', daysDiff: diffDays, label: deliveryDate }
}

export function formatWhatsAppPhone(rawPhone?: string | null): string {
  if (!rawPhone) return ''
  let clean = rawPhone.replace(/[\s\-()]/g, '')
  if (clean.startsWith('0')) {
    clean = '212' + clean.substring(1)
  } else if (clean.startsWith('+')) {
    clean = clean.substring(1)
  }
  return clean
}

export function getPaymentStatusLabel(total: number, paid: number): {
  key: 'unpaid' | 'partial' | 'paid'
  label: string
  color: string
} {
  if (paid <= 0) {
    return { key: 'unpaid', label: 'غير مدفوع', color: 'bg-rose-500/15 text-rose-300 border-rose-500/30' }
  }
  if (paid >= total && total > 0) {
    return { key: 'paid', label: 'مدفوع بالكامل', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' }
  }
  return { key: 'partial', label: 'مدفوع جزئياً', color: 'bg-amber-500/15 text-amber-300 border-amber-500/30' }
}