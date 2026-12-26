import { z } from 'zod'
import { maxQuantity, store } from './store'

const latinDigits = (input: string) =>
  input.replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))

export function normalizePhone(input: string) {
  return latinDigits(input)
    .replace(/[\s().\-\u200e\u200f\u202a-\u202e]/g, '')
    .replace(/^00212/, '+212')
    .replace(/^212/, '+212')
    .replace(/^\+2120/, '+212')
    .replace(/^0/, '+212')
}

// Collapse whitespace and drop control characters so stored values stay on one line.
const clean = (input: string) =>
  input
    .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
const line = (message: string, min: number, max: number) =>
  z
    .string({ error: message })
    .max(1000, message)
    .transform(clean)
    .pipe(z.string().min(min, message).max(max, message).regex(/\p{L}/u, message))

export const orderSchema = z.object({
  name: line('يرجى كتابة اسمك الكامل.', 2, 100),
  phone: z
    .string({ error: 'أدخل رقم هاتفك.' })
    .max(40, 'أدخل رقم هاتف مغربيًا صحيحًا.')
    .transform(normalizePhone)
    .pipe(z.string().regex(/^\+212[5-7]\d{8}$/, 'أدخل رقم هاتف مغربيًا صحيحًا، مثل 0612345678.')),
  city: line('يرجى إدخال اسم المدينة.', 2, 80).refine(
    (city) => !store.cities.length || store.cities.includes(city),
    'اختر مدينة من القائمة.',
  ),
  address: line('اكتب العنوان بالتفصيل لتسهيل التوصيل.', 4, 250),
  notes: z
    .string()
    .max(2000, 'الملاحظة طويلة جداً.')
    .default('')
    .transform((text) => clean(text) || null)
    .pipe(z.string().max(500, 'الملاحظة طويلة جداً.').nullable()),
  quantity: z.coerce
    .number({ error: 'يرجى مراجعة الكمية.' })
    .int('يرجى مراجعة الكمية.')
    .min(1, 'يرجى مراجعة الكمية.')
    .max(maxQuantity, 'يرجى مراجعة الكمية.'),
})
export type OrderInput = z.output<typeof orderSchema>
export type OrderErrors = Partial<Record<keyof OrderInput, string>>

export function parseOrder(
  data: FormData,
): { order: OrderInput; errors: null } | { order: null; errors: OrderErrors } {
  const values = Object.fromEntries(
    Object.keys(orderSchema.shape).map((key) => {
      const value = data.get(key)
      return [key, typeof value === 'string' ? value : undefined]
    }),
  )
  const result = orderSchema.safeParse(values)
  if (result.success) return { order: result.data, errors: null }
  const errors: OrderErrors = {}
  for (const issue of result.error.issues)
    errors[issue.path[0] as keyof OrderInput] ??= issue.message
  return { order: null, errors }
}
