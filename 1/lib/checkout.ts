import { validQuantity } from './store'

export const fields = [
  { key: 'name', label: 'الاسم الكامل', autoComplete: 'name', max: 100 },
  { key: 'phone', label: 'رقم الهاتف', autoComplete: 'tel', max: 28 },
  { key: 'city', label: 'المدينة', autoComplete: 'address-level2', max: 80 },
  { key: 'address', label: 'عنوان التوصيل', autoComplete: 'street-address', max: 250 },
] as const

export function normalizePhone(input: string) {
  return input
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))
    .replace(/[\s().-]/g, '')
    .replace(/^00212/, '+212')
    .replace(/^0/, '+212')
}

export function validate(data: FormData) {
  const text = (key: string) => String(data.get(key) ?? '').trim()
  const order = {
    name: text('name'),
    phone: normalizePhone(text('phone')),
    city: text('city'),
    address: text('address'),
    quantity: Number(text('quantity')),
  }
  const errors: Partial<Record<keyof typeof order, string>> = {}
  for (const field of fields) {
    if (!order[field.key] || text(field.key).length > field.max)
      errors[field.key] = 'يرجى إدخال ' + field.label + '.'
  }
  if (!/\p{L}/u.test(order.name)) errors.name = 'يرجى كتابة اسمك الكامل.'
  if (!/^\+212[567]\d{8}$/.test(order.phone))
    errors.phone = 'أدخل رقم هاتف مغربيًا صحيحًا.'
  if (!/\p{L}/u.test(order.city)) errors.city = 'يرجى كتابة اسم المدينة.'
  if (order.address.length < 4) errors.address = 'اكتب العنوان بالتفصيل لتسهيل التوصيل.'
  if (!validQuantity(order.quantity)) errors.quantity = 'يرجى مراجعة الكمية.'
  return { order, errors }
}
