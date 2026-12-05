'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Printer, Share2, X, Loader2, Image as ImageIcon } from 'lucide-react'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Capacitor } from '@capacitor/core'
import InvoiceTemplate from './InvoiceTemplate'

interface Props {
  order: any
  shop: any
}

export default function InvoiceButton({ order, shop }: Props) {
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [imageLoading, setImageLoading] = useState(false)

  const [paperSize, setPaperSize] = useState<'58mm' | '80mm'>(
    shop?.paper_size === '80mm' ? '80mm' : '58mm'
  )

  const printAreaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const invoiceDisplayNum = order.order_number
    ? String(order.order_number).padStart(3, '0')
    : order.id.slice(-6).toUpperCase()

  // 📐 القياس الحقيقي: 58mm = 181px | 80mm = 272px
  const targetWidthPx = paperSize === '80mm' ? 272 : 181
  const targetWidthMm = paperSize === '80mm' ? '80mm' : '58mm'

  // 🎯 دالة لعزل الـ DOM وتحجيمه على 181px بالضبط قبل الاستخراج
  const generateScaledImage = async (type: 'png' | 'blob') => {
    if (!printAreaRef.current) return null
    const { toPng, toBlob } = await import('html-to-image')

    const container = document.createElement('div')
    container.style.position = 'absolute'
    container.style.top = '-9999px'
    container.style.left = '-9999px'
    container.style.width = `${targetWidthPx}px`
    container.style.minWidth = `${targetWidthPx}px`
    container.style.maxWidth = `${targetWidthPx}px`
    container.style.backgroundColor = '#ffffff'

    const clone = printAreaRef.current.cloneNode(true) as HTMLElement
    clone.style.width = `${targetWidthPx}px`
    clone.style.maxWidth = `${targetWidthPx}px`
    clone.style.margin = '0'
    clone.style.padding = '0'

    container.appendChild(clone)
    document.body.appendChild(container)

    try {
      const options = {
        width: targetWidthPx,
        pixelRatio: 1,
        backgroundColor: '#ffffff',
        cacheBust: true,
      }

      const result =
        type === 'png'
          ? await toPng(container, options)
          : await toBlob(container, options)

      document.body.removeChild(container)
      return result
    } catch (err) {
      document.body.removeChild(container)
      throw err
    }
  }

  // 🖼️ تحميل الفاتورة كـ صورة PNG
  const handleDownloadImage = async () => {
    setImageLoading(true)
    try {
      const dataUrl = (await generateScaledImage('png')) as string
      if (!dataUrl) return

      const downloadLink = document.createElement('a')
      downloadLink.href = dataUrl
      downloadLink.download = `فاتورة-${invoiceDisplayNum}.png`
      downloadLink.click()
    } catch (error) {
      console.error('خطأ أثناء تحويل الفاتورة إلى صورة:', error)
      alert('حدث خطأ أثناء تحميل الصورة')
    } finally {
      setImageLoading(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleWhatsApp = async () => {
    setLoading(true)
    try {
      const creditText =
        order.remaining_amount > 0
          ? `\n💰 الباقي (الكريديت): ${order.remaining_amount} درهم.`
          : ''
      const messageText = `مرحباً ${order.customer_name} ✨،\n\nفاتورتكم رقم (#${invoiceDisplayNum}) من محل خياطة "${shop.name}" . ${creditText}`

      if (Capacitor.isNativePlatform()) {
        const dataUrl = (await generateScaledImage('png')) as string
        if (!dataUrl) return

        await Filesystem.writeFile({
          path: `فاتورة-${invoiceDisplayNum}.png`,
          data: dataUrl.split(',')[1],
          directory: Directory.Documents,
        })
        if (order.customer_phone) {
          const formattedPhone = order.customer_phone.startsWith('0')
            ? '212' + order.customer_phone.slice(1)
            : order.customer_phone
          window.open(
            `https://wa.me/${formattedPhone}?text=${encodeURIComponent(messageText)}`,
            '_blank'
          )
        }
      } else {
        const blob = (await generateScaledImage('blob')) as Blob
        if (!blob) return

        const url = URL.createObjectURL(blob)
        const downloadLink = document.createElement('a')
        downloadLink.href = url
        downloadLink.download = `فاتورة-${invoiceDisplayNum}.png`
        downloadLink.click()
        URL.revokeObjectURL(url)

        if (order.customer_phone) {
          const formattedPhone = order.customer_phone.startsWith('0')
            ? '212' + order.customer_phone.slice(1)
            : order.customer_phone
          window.open(
            `https://wa.me/${formattedPhone}?text=${encodeURIComponent(messageText)}`,
            '_blank'
          )
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          
          #print-invoice-root, #print-invoice-root * {
            visibility: visible !important;
            color: #000000 !important;
          }

          #print-invoice-root {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${targetWidthPx}px !important;
            max-width: ${targetWidthPx}px !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }

          @page {
            size: ${targetWidthMm} auto;
            margin: 0;
          }
        }
      `}</style>

      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="flex items-center gap-1.5 text-xs text-amber-400 font-medium hover:text-amber-300 transition-colors cursor-pointer"
      >
        <Printer size={14} />
        فاتورة
      </button>

      {showModal &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4"
            dir="rtl"
          >
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />

            <div className="relative z-10 bg-[#101714] border border-emerald-950/70 rounded-2xl w-full max-w-sm max-h-[90vh] flex flex-col overflow-hidden text-slate-100 shadow-2xl">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-emerald-950/70 bg-[#101714] shrink-0">
                <h3 className="font-bold text-sm text-white">
                  معاينة الفاتورة #{invoiceDisplayNum}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Paper Size Selector */}
              <div className="bg-[#101714]/90 px-4 py-2 border-b border-emerald-950/70 flex items-center justify-between text-xs shrink-0">
                <span className="text-slate-300 font-medium">مقاس الطابعة:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPaperSize('58mm')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      paperSize === '58mm'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'bg-slate-800 text-slate-300 border border-emerald-900/60 hover:border-slate-600'
                    }`}
                  >
                    58mm
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaperSize('80mm')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      paperSize === '80mm'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'bg-slate-800 text-slate-300 border border-emerald-900/60 hover:border-slate-600'
                    }`}
                  >
                    80mm
                  </button>
                </div>
              </div>

              {/* Scrollable Invoice Preview */}
              <div className="p-4 sm:p-5 flex-1 overflow-y-auto bg-[#090D0B]/80 flex items-start justify-center min-h-0">
                <div
                  id="print-invoice-root"
                  ref={printAreaRef}
                  style={{
                    width: `${targetWidthPx}px`,
                    minWidth: `${targetWidthPx}px`,
                    maxWidth: `${targetWidthPx}px`,
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    boxSizing: 'border-box',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
                    borderRadius: '4px',
                    padding: '0',
                  }}
                >
                  <InvoiceTemplate
                    order={order}
                    shop={shop}
                    paperSize={paperSize}
                    digital={true}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="px-4 py-3 flex gap-2 border-t border-emerald-950/70 bg-[#101714] shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadImage}
                  disabled={imageLoading}
                  className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {imageLoading ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <ImageIcon size={15} />
                  )}
                  صورة PNG
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex-1 bg-slate-800 border border-emerald-900/60 text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <Printer size={15} />
                  طباعة / PDF
                </button>
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  disabled={loading}
                  className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Share2 size={15} />
                  )}
                  واتساب
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
