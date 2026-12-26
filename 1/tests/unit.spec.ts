import { expect, test } from '@playwright/test'
import { normalizePhone, parseOrder } from '../lib/checkout'
import { adminPolicy } from '../lib/csp'
import { csvCell, customerWhatsApp, localPhone } from '../lib/orders'
import { canOrder, store, totals, whatsAppLink } from '../lib/store'

const form = (changes: Record<string, string> = {}) => {
  const data = new FormData()
  const values = {
    name: 'سعيد',
    phone: '0612345678',
    city: 'فاس',
    address: 'حي السلام 4',
    quantity: '2',
    ...changes,
  }
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

test('Moroccan phone formats', () => {
  for (const value of [
    '٠٦ ١٢ ٣٤ ٥٦ ٧٨',
    '06-12-34-56-78',
    '+212612345678',
    '00212612345678',
    '212612345678',
    '+212 (0)6 12 34 56 78',
  ])
    expect(normalizePhone(value)).toBe('+212612345678')
  for (const phone of ['', '0812345678', '061234567', '06123456789', '+33612345678', 'abc'])
    expect(parseOrder(form({ phone })).errors?.phone, phone).toBeTruthy()
  expect(localPhone('+212612345678')).toBe('06 12 34 56 78')
})

test('Order input is cleaned and checked', () => {
  expect(parseOrder(form({ name: '  سعيد \n  علي ', notes: ' ' })).order).toEqual({
    name: 'سعيد علي',
    phone: '+212612345678',
    city: 'فاس',
    address: 'حي السلام 4',
    quantity: 2,
    notes: null,
  })
  for (const [key, value] of [
    ['name', '12345'],
    ['name', 'س'.repeat(101)],
    ['city', ''],
    ['address', '12'],
    ['notes', 'س'.repeat(501)],
    ['quantity', '0'],
    ['quantity', '1.5'],
    ['quantity', '100'],
    ['quantity', 'NaN'],
  ])
    expect(Object.keys(parseOrder(form({ [key]: value })).errors ?? {}), key + value).toEqual([key])
})

test('Amounts use integer centimes and one delivery fee', () => {
  const original = { ...store }
  try {
    Object.assign(store, { price: 1234, delivery: 345, whatsApp: '', cities: [] })
    expect(totals(3)).toEqual({ subtotal: 3702, delivery: 345, total: 4047 })
    expect(whatsAppLink(1)).toBeNull()
    store.whatsApp = 'invalid'
    expect(whatsAppLink(2)).toBeNull()
    store.whatsApp = '12025550123'
    expect(new URL(whatsAppLink(2)!).searchParams.get('text')).toContain('الكمية المطلوبة: 2')
    store.cities = ['طنجة']
    expect(parseOrder(form()).errors?.city).toBeTruthy()
    expect(parseOrder(form({ city: 'طنجة' })).errors).toBeNull()
    store.delivery = null
    expect(canOrder()).toBe(false)
  } finally {
    Object.assign(store, original)
  }
})

test('Spreadsheet cells cannot run formulas', () => {
  expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"')
  for (const start of ['+1', '-1', '@a', ' =1']) expect(csvCell(start)).toBe('"\'' + start + '"')
  expect(csvCell(-5)).toBe('"-5"')
  expect(csvCell(null)).toBe('""')
})

test('Links and policies', () => {
  const link = new URL(customerWhatsApp({ phone: '+212612345678', reference: 'AB12' }, 'x'))
  expect(link.pathname).toBe('/212612345678')
  expect(adminPolicy('n')).not.toContain("script-src 'self' 'unsafe-inline'")
})
