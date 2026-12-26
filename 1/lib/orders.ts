import type { Database } from './database.types'

export type OrderStatus = Database['public']['Enums']['order_status']
export const statuses: Record<OrderStatus, string> = {
  new: 'جديد',
  confirmed: 'تم التأكيد',
  shipped: 'قيد الشحن',
  delivered: 'تم التسليم',
  cancelled: 'ملغى',
}
export const isStatus = (value: unknown): value is OrderStatus =>
  typeof value === 'string' && Object.hasOwn(statuses, value)

const dates = new Intl.DateTimeFormat('ar-MA-u-nu-latn', {
  timeZone: 'Africa/Casablanca',
  dateStyle: 'medium',
  timeStyle: 'short',
})
export const formatDate = (iso: string) => dates.format(new Date(iso))

/** +212612345678 becomes 06 12 34 56 78 */
export const localPhone = (phone: string) =>
  phone.replace(/^\+212/, '0').replace(/(\d{2})(?=\d)/g, '$1 ')

export const customerWhatsApp = (order: { phone: string; reference: string }, brand: string) =>
  'https://wa.me/' +
  order.phone.slice(1) +
  '?text=' +
  encodeURIComponent('السلام عليكم، معك متجر ' + brand + ' بخصوص طلبك رقم ' + order.reference + '.')

/** Spreadsheet-safe CSV cell: quoted, and never interpreted as a formula. */
export function csvCell(value: string | number | null) {
  const text = String(value ?? '')
  const safe = typeof value === 'string' && /^[\s]*[=+\-@]/.test(text) ? "'" + text : text
  return '"' + safe.replace(/"/g, '""') + '"'
}
