import type { NextRequest } from 'next/server'
import { csvCell, formatDate, localPhone, statuses } from '@/lib/orders'
import { readFilters } from '@/lib/server/filters'
import { requireAdmin } from '@/lib/server/supabase'

export const maxDuration = 30
const batch = 1000

export async function GET(request: NextRequest) {
  const { db } = await requireAdmin()
  const { args } = readFilters(Object.fromEntries(request.nextUrl.searchParams))
  const header = [
    'رقم الطلب',
    'التاريخ',
    'الحالة',
    'الاسم',
    'الهاتف',
    'المدينة',
    'العنوان',
    'ملاحظات',
    'المنتج',
    'الكمية',
    'ثمن الوحدة',
    'التوصيل',
    'المجموع',
  ]
  const lines = [header.map(csvCell).join(',')]
  for (let offset = 0; ; offset += batch) {
    const { data, error } = await db.rpc('search_orders', {
      ...args,
      p_limit: batch,
      p_offset: offset,
    })
    if (error) {
      console.error('export failed:', error.code)
      return new Response('Export failed', { status: 500 })
    }
    for (const o of data)
      lines.push(
        [
          o.reference,
          formatDate(o.created_at),
          statuses[o.status],
          o.customer_name,
          localPhone(o.phone),
          o.city,
          o.address,
          o.notes,
          o.product,
          o.quantity,
          o.unit_price_centimes / 100,
          o.delivery_centimes / 100,
          o.total_centimes / 100,
        ]
          .map(csvCell)
          .join(','),
      )
    if (data.length < batch) break
  }
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' })
  // The byte order mark makes Excel read Arabic correctly.
  return new Response('\ufeff' + lines.join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="orders-' + day + '.csv"',
      'Cache-Control': 'private, no-store',
    },
  })
}
