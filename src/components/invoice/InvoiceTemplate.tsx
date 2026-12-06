'use client'

import React from 'react'
import { usePro } from '@/components/providers/ProProvider'
import BarcodeSVG from '@/components/invoice/BarcodeSVG'
import { getGarmentLabel, getPaymentStatusLabel } from '@/lib/tailoring'

interface OrderItem {
  id: string
  service_name: string
  quantity: number
  price: number
  color?: string | null
  is_delivered?: boolean
  delivered_at?: string | null
  status?: string
}

interface InvoiceProps {
  order: {
    id: string
    order_number?: number
    customer_name: string
    customer_phone: string | null
    total_amount: number
    amount_paid: number
    remaining_amount: number
    status: string
    created_at: string
    delivery_date: string | null
    fitting_date?: string | null
    garment_type?: string | null
    fabric_source?: string | null
    fabric_meters?: number | null
    fabric_color?: string | null
    fabric_cost?: number
    sewing_cost?: number
    embroidery_cost?: number
    accessories_cost?: number
    profit_margin?: number
    measurements?: Record<string, string> | null
    notes?: string | null
    order_items: OrderItem[]
  }
  shop: {
    name: string
    phone: string | null
    address: string | null
    theme_color: string
    logo_url?: string | null
    paper_size?: '58mm' | '80mm'
    footer_text?: string | null
    show_logo?: boolean
    show_phone?: boolean
  }
  paperSize?: '58mm' | '80mm'
  digital?: boolean
  isThermal58?: boolean
}

export default function InvoiceTemplate({
  order,
  shop,
  paperSize,
  digital = false,
  isThermal58 = false,
}: InvoiceProps) {
  const { isPro } = usePro()

  const activePaperSize = paperSize || shop.paper_size || '58mm'
  const isEffectiveThermal58 = isThermal58 || activePaperSize === '58mm'

  const orderNum = order.order_number
    ? String(order.order_number).padStart(6, '0')
    : order.id.slice(-6).toUpperCase()

  const formattedDate = order.created_at
    ? new Date(order.created_at).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
    : ''

  const allItems = order.order_items || []
  const ITEMS_PER_PAGE = digital || isEffectiveThermal58 ? 100 : 10

  const pages: OrderItem[][] = []
  for (let i = 0; i < allItems.length; i += ITEMS_PER_PAGE) {
    pages.push(allItems.slice(i, i + ITEMS_PER_PAGE))
  }
  if (pages.length === 0) pages.push([])

  const hasCostBreakdown =
    Number(order.fabric_cost || 0) > 0 ||
    Number(order.sewing_cost || 0) > 0 ||
    Number(order.embroidery_cost || 0) > 0 ||
    Number(order.accessories_cost || 0) > 0 ||
    Number(order.profit_margin || 0) > 0

  const payStatus = getPaymentStatusLabel(
    Number(order.total_amount || 0),
    Number(order.amount_paid || 0)
  )

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0px',
        width: isEffectiveThermal58
          ? '58mm'
          : activePaperSize === '80mm'
          ? '80mm'
          : digital
          ? '511px'
          : '100%',
        minWidth: isEffectiveThermal58
          ? '58mm'
          : activePaperSize === '80mm'
          ? '80mm'
          : digital
          ? '511px'
          : '100%',
        maxWidth: isEffectiveThermal58
          ? '58mm'
          : activePaperSize === '80mm'
          ? '80mm'
          : digital
          ? '511px'
          : '100%',
        backgroundColor: '#ffffff',
        padding: '0px',
        margin: '0px',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @media print {
          .item-delivered-text {
            text-decoration: line-through !important;
            color: #9ca3af !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .item-delivered-price {
            text-decoration: none !important;
            color: #6b7280 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {pages.map((pageItems, pageIndex) => {
        const isLastPage = pageIndex === pages.length - 1

        return (
          <div
            key={pageIndex}
            id={`invoice-capture-page-${pageIndex}`}
            style={{
              width: '100%',
              backgroundColor: '#ffffff',
              fontFamily: 'Cairo, Arial, sans-serif',
              color: '#000000',
              padding: isEffectiveThermal58 ? '2px' : '6px',
              direction: 'rtl',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              margin: '0 auto',
              fontSize: isEffectiveThermal58 ? '10px' : '11px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                borderBottom: '1px dashed #000',
                paddingBottom: '4px',
                marginBottom: '2px',
                gap: '2px',
              }}
            >
              {isPro && shop.show_logo !== false && shop.logo_url && (
                <img
                  src={shop.logo_url}
                  alt="Logo"
                  style={{
                    maxHeight: '35px',
                    maxWidth: '80px',
                    objectFit: 'contain',
                    marginBottom: '2px',
                  }}
                />
              )}

              <h3
                style={{
                  fontSize: '13px',
                  fontWeight: 'bold',
                  margin: 0,
                  color: '#000',
                }}
              >
                {shop.name ? shop.name.toUpperCase() : 'KHAYATPRO'}
              </h3>

              <span style={{ fontSize: '9px', color: '#333' }}>
                خياطة تقليدية وعصرية
              </span>

              {isPro && shop.address && (
                <span style={{ fontSize: '9px', color: '#333' }}>
                  {shop.address}
                </span>
              )}

              {shop.show_phone !== false && shop.phone && (
                <span
                  style={{ fontSize: '9px', fontWeight: 'bold', direction: 'ltr' }}
                >
                  Tél: {shop.phone}
                </span>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  width: '100%',
                  marginTop: '4px',
                  borderTop: '1px dashed #ccc',
                  paddingTop: '3px',
                }}
              >
                <span style={{ fontWeight: 'bold' }}>وصل: N° {orderNum}</span>
                <span style={{ fontWeight: 'bold' }}>{formattedDate}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  width: '100%',
                }}
              >
                <span>الزبون: {order.customer_name}</span>
                {order.customer_phone && (
                  <span dir="ltr">{order.customer_phone}</span>
                )}
              </div>

              {(order.garment_type || order.fabric_source || order.fitting_date || order.delivery_date) && (
                <div
                  style={{
                    width: '100%',
                    textAlign: 'right',
                    fontSize: isEffectiveThermal58 ? '8.5px' : '9.5px',
                    borderTop: '1px dotted #ccc',
                    marginTop: '2px',
                    paddingTop: '2px',
                    lineHeight: 1.4,
                  }}
                >
                  {order.garment_type && (
                    <div>اللباس: {getGarmentLabel(order.garment_type)}</div>
                  )}
                  {order.fabric_source && (
                    <div>
                      القماش: {order.fabric_source === 'tailor' ? 'من عند الخياط' : 'من عند الزبون'}
                      {order.fabric_meters ? ` (${order.fabric_meters} م)` : ''}
                      {order.fabric_color ? ` — ${order.fabric_color}` : ''}
                    </div>
                  )}
                  {order.fitting_date && (
                    <div>موعد التجربة: {order.fitting_date}</div>
                  )}
                  {order.delivery_date && (
                    <div style={{ fontWeight: 'bold' }}>
                      تاريخ التسليم: {order.delivery_date}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div
              style={{
                border: '1px solid #000',
                borderRadius: '2px',
                overflow: 'hidden',
                marginTop: '2px',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: isEffectiveThermal58 ? '9px' : '11px',
                  textAlign: 'right',
                }}
              >
                <thead
                  style={{
                    backgroundColor: '#f1f1f1',
                    borderBottom: '1px solid #000',
                  }}
                >
                  <tr>
                    <th
                      style={{
                        padding: '3px',
                        textAlign: 'center',
                        borderLeft: '1px solid #000',
                        width: '25px',
                      }}
                    >
                      العدد
                    </th>
                    <th
                      style={{ padding: '3px 4px', borderLeft: '1px solid #000' }}
                    >
                      التفصيل
                    </th>
                    <th
                      style={{ padding: '3px 4px', textAlign: 'left', width: '52px' }}
                    >
                      الثمن
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((item) => {
                    const isDelivered = Boolean(
                      item.is_delivered ||
                        item.delivered_at ||
                        item.status === 'delivered'
                    )
                    return (
                      <tr
                        key={item.id}
                        style={{
                          borderBottom: '1px dotted #ccc',
                          backgroundColor: isDelivered
                            ? '#f9f9f9'
                            : 'transparent',
                        }}
                      >
                        <td
                          style={{
                            textAlign: 'center',
                            borderLeft: '1px solid #ccc',
                            textDecoration: isDelivered ? 'line-through' : 'none',
                          }}
                        >
                          {item.quantity}
                        </td>
                        <td
                          style={{
                            padding: '0 4px',
                            borderLeft: '1px solid #ccc',
                            textDecoration: isDelivered ? 'line-through' : 'none',
                          }}
                        >
                          {item.service_name}
                          {item.color ? ` - ${item.color}` : ''}
                        </td>
                        <td
                          style={{ padding: '0 4px', textAlign: 'left' }}
                          dir="ltr"
                        >
                          {(item.price * item.quantity).toFixed(2)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {isLastPage && hasCostBreakdown && (
              <div
                style={{
                  border: '1px dashed #999',
                  padding: '3px 4px',
                  fontSize: isEffectiveThermal58 ? '8.5px' : '9.5px',
                  marginTop: '2px',
                  lineHeight: 1.4,
                }}
              >
                <div style={{ fontWeight: 'bold', marginBottom: '1px' }}>تفصيل الثمن:</div>
                {Number(order.fabric_cost || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>القماش:</span>
                    <span dir="ltr">{Number(order.fabric_cost).toFixed(2)} د.م</span>
                  </div>
                )}
                {Number(order.sewing_cost || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>الخياطة (Façon):</span>
                    <span dir="ltr">{Number(order.sewing_cost).toFixed(2)} د.م</span>
                  </div>
                )}
                {Number(order.embroidery_cost || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>التطريز / الصنعة:</span>
                    <span dir="ltr">{Number(order.embroidery_cost).toFixed(2)} د.م</span>
                  </div>
                )}
                {Number(order.accessories_cost || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>الإكسسوارات:</span>
                    <span dir="ltr">{Number(order.accessories_cost).toFixed(2)} د.م</span>
                  </div>
                )}
                {Number(order.profit_margin || 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>هامش الربح:</span>
                    <span dir="ltr">{Number(order.profit_margin).toFixed(2)} د.م</span>
                  </div>
                )}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
                padding: '4px 2px',
                borderTop: '1px dashed #000',
                marginTop: '2px',
              }}
            >
              {isLastPage && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: '1px',
                    fontSize: isEffectiveThermal58 ? '10px' : '11px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      width: '100%',
                    }}
                  >
                    <span>المجموع:</span>
                    <span dir="ltr" style={{ fontWeight: 'bold' }}>
                      {Number(order.total_amount).toFixed(2)} MAD
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      width: '100%',
                    }}
                  >
                    <span>العربون / المؤدى:</span>
                    <span dir="ltr">{Number(order.amount_paid).toFixed(2)} MAD</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      width: '100%',
                      borderTop: '1px solid #000',
                      paddingTop: '2px',
                      fontWeight: 'bold',
                    }}
                  >
                    <span>الباقي:</span>
                    <span dir="ltr">{Number(order.remaining_amount).toFixed(2)} MAD</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      width: '100%',
                      fontSize: '9px',
                    }}
                  >
                    <span>حالة الدفع:</span>
                    <span style={{ fontWeight: 'bold' }}>{payStatus.label}</span>
                  </div>
                </div>
              )}

              {isLastPage && <BarcodeSVG value={orderNum} height={32} />}

              <div style={{ textAlign: 'center', marginTop: '4px' }}>
                <p
                  style={{
                    fontSize: '7px',
                    fontWeight: 'bold',
                    color: '#000',
                    margin: 0,
                  }}
                >
                  {shop.footer_text || 'شكراً على ثقتكم — KhayatPro'}
                </p>
                {!isPro && (
                  <p
                    style={{
                      fontSize: '7px',
                      color: '#555',
                      margin: '2px 0 0 0',
                    }}
                  >
                    Powered by KhayatPro
                  </p>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}