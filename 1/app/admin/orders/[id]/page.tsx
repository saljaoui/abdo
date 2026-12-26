import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, MessageCircle, Phone } from 'lucide-react'
import { z } from 'zod'
import { customerWhatsApp, formatDate, localPhone, statuses } from '@/lib/orders'
import { requireAdmin } from '@/lib/server/supabase'
import { money, store } from '@/lib/store'
import { resendNotifications } from '../../actions'
import { StatusForm } from '../../forms'
import { AdminHeader } from '../../header'

const channels: Record<string, string> = { telegram: 'تيليغرام', whatsapp: 'واتساب' }
const states: Record<string, string> = {
  pending: 'في انتظار الإرسال',
  sending: 'جارٍ الإرسال',
  sent: 'تم الإرسال',
  failed: 'فشل الإرسال',
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { db, email } = await requireAdmin()
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [found, notifications] = await Promise.all([
    db.from('orders').select('*').eq('id', id).maybeSingle(),
    db.from('order_notifications').select('*').eq('order_id', id).order('channel'),
  ])
  if (found.error) throw new Error('order ' + found.error.code)
  const order = found.data
  if (!order) notFound()
  const unsent = notifications.data?.some((n) => n.status === 'failed' || n.status === 'pending')
  const rows = [
    ['الاسم الكامل', order.customer_name],
    ['المدينة', order.city],
    ['عنوان التوصيل', order.address],
    ['ملاحظات العميل', order.notes ?? 'لا توجد'],
    ['المنتج', order.product],
    ['ثمن الوحدة', money(order.unit_price_centimes)],
    ['الكمية', order.quantity],
    ['التوصيل', order.delivery_centimes ? money(order.delivery_centimes) : 'مجاني'],
    ['المجموع', money(order.total_centimes)],
    ['الدفع', order.payment_method === 'cash_on_delivery' ? 'نقداً عند الاستلام' : 'يُحدَّد مع العميل'],
    ['تاريخ الطلب', formatDate(order.created_at)],
    ['آخر تعديل', formatDate(order.updated_at)],
  ]
  return (
    <>
      <AdminHeader email={email} />
      <main className="admin-wrap order">
        <Link className="back" href="/admin">
          <ArrowRight size={18} /> كل الطلبات
        </Link>
        <h1>
          طلب <bdi dir="ltr">{order.reference}</bdi>{' '}
          <span className={'badge ' + order.status}>{statuses[order.status]}</span>
        </h1>
        <div className="contact-actions">
          <a className="button" href={'tel:' + order.phone}>
            <Phone size={19} /> اتصل <bdi dir="ltr">{localPhone(order.phone)}</bdi>
          </a>
          <a
            className="button whatsapp-button"
            href={customerWhatsApp(order, store.brand)}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={19} /> واتساب
          </a>
        </div>
        <StatusForm id={order.id} status={order.status} />
        <dl>
          {rows.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <section className="notifications">
          <h2>الإشعارات</h2>
          {notifications.data?.length ? (
            <ul>
              {notifications.data.map((n) => (
                <li key={n.id}>
                  {channels[n.channel]}: {states[n.status]}
                  {n.last_error && (
                    <small dir="ltr">
                      {n.last_error} ({n.attempts})
                    </small>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>لم تكن الإشعارات مفعّلة عند تسجيل هذا الطلب.</p>
          )}
          {unsent && (
            <form action={resendNotifications}>
              <input type="hidden" name="id" value={order.id} />
              <button className="button small quiet">إعادة الإرسال الآن</button>
            </form>
          )}
        </section>
      </main>
    </>
  )
}
