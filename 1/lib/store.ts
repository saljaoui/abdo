// Storefront settings are public and read at build time. Leave unknown amounts blank.
function amount(input: string | undefined, allowZero = false) {
  const value = input?.trim()
  if (!value || !/^\d+(\.\d{1,2})?$/.test(value)) return null
  const cents = Math.round(Number(value) * 100)
  return Number.isSafeInteger(cents) && (allowZero || cents > 0) ? cents : null
}

export const store = {
  brand: 'فورما',
  product: 'قطّاعة ومبشرة فورما اليدوية',
  currency: 'MAD',
  price: amount(process.env.NEXT_PUBLIC_PRICE_MAD),
  delivery: amount(process.env.NEXT_PUBLIC_DELIVERY_MAD, true),
  cashOnDelivery: process.env.NEXT_PUBLIC_CASH_ON_DELIVERY === 'true',
  whatsApp: process.env.NEXT_PUBLIC_WHATSAPP?.trim().replace(/^\+/, '') || '',
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || '',
  included:
    'قطّاعة يدوية بمقبض دوّار وثلاث شفرات أسطوانية قابلة للتبديل، للتقطيع إلى شرائح والبشر الخشن والناعم.',
  privacy:
    'نحفظ الكمية في متصفّحك. عند تأكيد الطلب، نحفظ اسمك ورقم هاتفك ومدينتك وعنوانك وتفاصيل الطلب للتواصل معك وترتيب التوصيل.',
  returns: process.env.NEXT_PUBLIC_RETURNS_AR || '',
}

export const navigation = [
  ['المنتج', '#product'],
  ['الشفرات', '#features'],
  ['طريقة الاستخدام', '#how-it-works'],
  ['أسئلة شائعة', '#faq'],
]

export function whatsAppLink(quantity: number) {
  if (!/^[1-9]\d{7,14}$/.test(store.whatsApp)) return null
  return (
    'https://wa.me/' +
    store.whatsApp +
    '?text=' +
    encodeURIComponent(
      'السلام عليكم، أرغب في طلب ' +
        store.product +
        '. الكمية المطلوبة: ' +
        quantity +
        '. هل يمكن تأكيد السعر وتكلفة التوصيل؟',
    )
  )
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
export function shipping() {
  if (store.delivery === null) return 'نتواصل معك لتأكيد تكلفة التوصيل إلى مدينتك قبل اعتماد الطلب.'
  return 'تكلفة التوصيل للطلب هي ' + money(store.delivery) + '.'
}
