'use server'

import { cookies } from 'next/headers'
import { after } from 'next/server'
import { z } from 'zod'
import { store, totals } from '@/lib/store'
import { parseOrder, type OrderErrors } from '@/lib/checkout'
import { allowed, clientIp, human } from '@/lib/server/protection'
import { deliverNotifications, enabledChannels } from '@/lib/server/notifications'
import { serviceClient } from '@/lib/server/supabase'
import { confirmationCookie } from '@/lib/server/confirmation'

export type OrderResult = { ok: true } | { ok: false; error: string; errors?: OrderErrors }
const fail = (error: string, errors?: OrderErrors): OrderResult => ({ ok: false, error, errors })

export async function requestOrder(data: FormData): Promise<OrderResult> {
  if (!(data instanceof FormData)) return fail('تعذّر قراءة الطلب.')
  // Hidden from people. The message is honest in case a browser filled it in.
  if (data.get('website')) return fail('تعذّر التحقق من الطلب. حدّث الصفحة وحاول من جديد.')
  const { order, errors } = parseOrder(data)
  if (!order) return fail('يرجى مراجعة البيانات المطلوبة.', errors)
  const key = z.uuid().safeParse(data.get('key'))
  if (!key.success) return fail('حدّث الصفحة وحاول من جديد.')

  const amounts = totals(order.quantity)
  if (store.price === null || store.delivery === null || amounts.total === null)
    return fail('الطلب عبر الموقع غير متاح حالياً.')
  // The displayed total is only compared, never used: it catches a page opened before a price change.
  if (data.get('total') !== String(amounts.total))
    return fail('تغيّر الثمن منذ فتح الصفحة. حدّث الصفحة لرؤية المجموع الجديد.')

  try {
    const ip = await clientIp()
    // Mobile networks share addresses between many customers, so this is deliberately generous.
    if (!(await allowed('order', ip, 20, 600)))
      return fail('استقبلنا طلبات كثيرة من شبكتك. انتظر 10 دقائق وحاول من جديد.')
    if (!(await human(data.get('cf-turnstile-response'), ip)))
      return fail('لم يكتمل التحقق الأمني. أعد المحاولة.')

    const { data: rows, error } = await serviceClient().rpc('place_order', {
      p_key: key.data,
      p_name: order.name,
      p_phone: order.phone,
      p_city: order.city,
      p_address: order.address,
      p_notes: order.notes as string,
      p_product: store.product,
      p_quantity: order.quantity,
      p_unit_price: store.price,
      p_delivery: store.delivery,
      p_payment: store.cashOnDelivery ? 'cash_on_delivery' : 'to_confirm',
      p_channels: enabledChannels(),
    })
    // error.details can contain customer data, so only the code is logged.
    if (error) throw new Error('place_order ' + error.code)
    const placed = rows[0]
    if (placed.outcome === 'limited')
      return fail('وصلتنا عدة طلبات بهذا الرقم اليوم. سنتصل بك لتأكيدها.')

    ;(await cookies()).set(confirmationCookie.name, placed.id + '.' + placed.outcome, {
      ...confirmationCookie.options,
    })
    after(() => deliverNotifications())
    return { ok: true }
  } catch (e) {
    console.error('order failed:', e instanceof Error ? e.message : 'unknown')
    return fail('تعذّر تأكيد تسجيل الطلب. أعد المحاولة بعد لحظات، ولن يُسجَّل طلبك مرتين.')
  }
}
