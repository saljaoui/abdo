import type { Metadata } from 'next'
import Link from 'next/link'
import { Check, MessageCircle, PhoneCall, Truck } from 'lucide-react'
import { TrackOrder } from '@/components/analytics'
import { PlainPage } from '@/components/shell'
import { confirmedOrder } from '@/lib/server/confirmation'
import { money, whatsAppLink } from '@/lib/store'

export const metadata: Metadata = {
  title: 'تأكيد الطلب',
  robots: { index: false, follow: false },
}

export default async function Confirmed() {
  const order = await confirmedOrder()
  const link = whatsAppLink()
  if (!order)
    return (
      <PlainPage>
        <main id="main" className="wrap section confirmation">
          <h1>لا يوجد طلب حديث في هذا المتصفّح</h1>
          <p>إذا سجّلت طلباً من قبل فهو محفوظ لدينا، وسنتصل بك لتأكيده.</p>
          <Link className="button" href="/#shop">
            العودة إلى المتجر
          </Link>
        </main>
      </PlainPage>
    )
  const cash = order.payment_method === 'cash_on_delivery'
  return (
    <PlainPage>
      <main id="main" className="wrap section confirmation">
        <span className="done">
          <Check size={38} aria-hidden="true" />
        </span>
        <h1>شكراً لك، تم استلام طلبك</h1>
        <p>
          رقم طلبك{' '}
          <bdi dir="ltr" className="reference">
            {order.reference}
          </bdi>
        </p>
        {order.changed && (
          <p className="notice" role="status">
            كان هذا الطلب مسجّلاً ببيانات سابقة، ولم ننشئ طلباً ثانياً. أخبرنا بالتعديل عند اتصالنا بك.
          </p>
        )}
        <dl className="receipt">
          <div>
            <dt>{order.product}</dt>
            <dd>× {order.quantity}</dd>
          </div>
          <div>
            <dt>التوصيل</dt>
            <dd>{order.delivery_centimes ? money(order.delivery_centimes) : 'مجاني'}</dd>
          </div>
          <div className="sum">
            <dt>{cash ? 'تدفع عند الاستلام' : 'المجموع'}</dt>
            <dd>{money(order.total_centimes)}</dd>
          </div>
        </dl>
        <h2>ماذا بعد؟</h2>
        <ol className="next-steps">
          <li>
            <PhoneCall size={22} aria-hidden="true" /> نتصل بك على رقم هاتفك لتأكيد الطلب والعنوان.
          </li>
          <li>
            <Truck size={22} aria-hidden="true" /> بعد التأكيد نرسل طلبك إلى عنوانك.
          </li>
          <li>
            <Check size={22} aria-hidden="true" />
            {cash ? 'تدفع نقداً عند الاستلام. لم تدفع أي مبلغ الآن.' : 'لم تدفع أي مبلغ الآن.'}
          </li>
        </ol>
        {link && (
          <a className="whatsapp" href={link} target="_blank" rel="noreferrer">
            <MessageCircle size={20} /> لديك سؤال؟ راسلنا عبر واتساب
          </a>
        )}
        <TrackOrder
          reference={order.reference}
          quantity={order.quantity}
          value={order.total_centimes - order.delivery_centimes}
        />
      </main>
    </PlainPage>
  )
}
