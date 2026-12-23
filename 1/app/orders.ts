'use server'

import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { store, totals } from '@/lib/store'
import { validate } from '@/lib/checkout'

export async function requestOrder(data: FormData) {
  const { order, errors } = validate(data)
  if (Object.keys(errors).length) return { error: Object.values(errors)[0] }
  const id = crypto.randomUUID()
  const amounts = totals(order.quantity)
  const record = {
    id,
    created: new Date().toISOString(),
    ...order,
    product: store.product,
    currency: store.currency,
    unitPriceCentimes: store.price,
    amountsCentimes: amounts,
    payment: store.cashOnDelivery ? 'cash_on_delivery' : 'to_confirm',
    status: amounts.total === null ? 'awaiting_quote' : 'received',
  }
  try {
    const directory = process.env.ORDER_DIRECTORY || '.data/orders'
    await mkdir(directory, { recursive: true, mode: 0o700 })
    await writeFile(
      path.join(/* turbopackIgnore: true */ directory, id + '.json'),
      JSON.stringify(record),
      { flag: 'wx', mode: 0o600 },
    )
    return { id }
  } catch {
    return { error: 'تعذّر تسجيل الطلب. يرجى المحاولة من جديد.' }
  }
}
