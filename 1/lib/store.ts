// Public storefront settings, read at build time. Leave unknown values blank: nothing is invented.
function amount(input: string | undefined, allowZero = false) {
  const value = input?.trim()
  if (!value || !/^\d{1,6}(\.\d{1,2})?$/.test(value)) return null
  const cents = Math.round(Number(value) * 100)
  return allowZero || cents > 0 ? cents : null
}

export const store = {
  brand: 'فورما',
  product: 'قطّاعة ومبشرة فورما اليدوية',
  currency: 'MAD',
  price: amount(process.env.NEXT_PUBLIC_PRICE_MAD),
  delivery: amount(process.env.NEXT_PUBLIC_DELIVERY_MAD, true),
  cashOnDelivery: process.env.NEXT_PUBLIC_CASH_ON_DELIVERY === 'true',
  // Empty: any Moroccan city is accepted. Otherwise customers choose from this list.
  cities: (process.env.NEXT_PUBLIC_CITIES_AR ?? '')
    .split(/[,،]/)
    .map((city) => city.trim())
    .filter(Boolean),
  whatsApp: process.env.NEXT_PUBLIC_WHATSAPP?.trim().replace(/^\+/, '') || '',
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || '',
  returns: process.env.NEXT_PUBLIC_RETURNS_AR?.trim() || '',
  seller: process.env.NEXT_PUBLIC_SELLER_AR?.trim() || '',
  // Placeholder values: shows a banner and keeps search engines out.
  demo: process.env.NEXT_PUBLIC_DEMO === 'true',
  included:
    'قطّاعة يدوية بمقبض دوّار وثلاث شفرات أسطوانية قابلة للتبديل، للتقطيع إلى شرائح والبشر الخشن والناعم.',
}

// Add confirmed facts here (dimensions, weight, materials, cleaning). They appear in the product details.
export const specifications: [name: string, value: string][] = [
  ['طريقة التشغيل', 'مقبض دوّار يدوي'],
  ['عدد الشفرات', '3 شفرات قابلة للتبديل'],
  ['اللون', 'فحمي بلمسات برتقالية'],
]

export const navigation = [
  ['المنتج', '/#product'],
  ['الشفرات', '/#features'],
  ['طريقة الاستخدام', '/#how-it-works'],
  ['أسئلة شائعة', '/#faq'],
]

export const canOrder = () => store.price !== null && store.delivery !== null

export function whatsAppLink(quantity?: number) {
  if (!/^[1-9]\d{7,14}$/.test(store.whatsApp)) return null
  const text =
    quantity === undefined
      ? 'السلام عليكم، لدي سؤال بخصوص ' + store.product + '.'
      : 'السلام عليكم، أرغب في طلب ' + store.product + '. الكمية المطلوبة: ' + quantity + '.'
  return 'https://wa.me/' + store.whatsApp + '?text=' + encodeURIComponent(text)
}

const formatter = new Intl.NumberFormat('ar-MA-u-nu-latn', { maximumFractionDigits: 2 })
export const money = (cents: number) => formatter.format(cents / 100) + ' درهم'

export function totals(quantity: number) {
  const subtotal = store.price === null ? null : store.price * quantity
  return {
    subtotal,
    delivery: store.delivery,
    total: subtotal === null || store.delivery === null ? null : subtotal + store.delivery,
  }
}

export const maxQuantity = 99
export function validQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= maxQuantity
}

export function deliveryLabel() {
  if (store.delivery === null) return 'نؤكدها عند التواصل'
  return store.delivery === 0 ? 'مجاني' : money(store.delivery)
}
export function shipping() {
  if (store.delivery === null) return 'نتواصل معك لتأكيد تكلفة التوصيل إلى مدينتك.'
  const cost =
    store.delivery === 0
      ? 'التوصيل مجاني.'
      : 'تكلفة التوصيل ' + money(store.delivery) + ' للطلب كاملاً، مهما كانت الكمية.'
  return store.cities.length ? cost + ' نوصل إلى: ' + store.cities.join('، ') + '.' : cost
}
export const payment = () =>
  store.cashOnDelivery
    ? 'تدفع نقداً عند استلام الطلب.'
    : 'نتفق معك على طريقة الدفع عند الاتصال لتأكيد الطلب.'
