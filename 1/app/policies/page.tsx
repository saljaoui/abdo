import type { Metadata } from 'next'
import { ConsentReset } from '@/components/analytics'
import { PlainPage } from '@/components/shell'
import { trackingConfigured } from '@/lib/tracking-config'
import { siteUrl } from '@/lib/site'
import { payment, shipping, store, whatsAppLink } from '@/lib/store'

export const metadata: Metadata = {
  title: 'التوصيل والإرجاع والخصوصية',
  description: 'معلومات التوصيل والدفع والإرجاع وحماية بياناتك في متجر ' + store.brand + '.',
  alternates: { canonical: siteUrl ? '/policies' : undefined },
}

export default function Policies() {
  const whatsApp = whatsAppLink()
  const usesWhatsApp = !!process.env.WHATSAPP_ACCESS_TOKEN
  const usesTelegram = !!process.env.TELEGRAM_BOT_TOKEN
  const contact = whatsApp || store.email
  return (
    <PlainPage>
      <main id="main" className="wrap section policies">
        <h1>معلومات الطلب والخصوصية</h1>
        <section id="delivery">
          <h2>التوصيل والدفع</h2>
          <p>
            {shipping()} {payment()}
          </p>
          <p>نتصل بك لتأكيد الطلب والعنوان قبل الإرسال.</p>
        </section>
        {store.returns && (
          <section id="returns">
            <h2>الإرجاع والاستبدال</h2>
            <p className="multiline">{store.returns}</p>
          </section>
        )}
        <section id="privacy">
          <h2>سياسة الخصوصية</h2>
          <h3>ما الذي نحفظه؟</h3>
          <p>
            عند تأكيد الطلب نحفظ اسمك ورقم هاتفك ومدينتك وعنوانك وملاحظاتك وتفاصيل الطلب. نستخدمها
            للاتصال بك وتوصيل الطلب ومتابعته بعد البيع، ولا نبيعها لأحد.
          </p>
          <p>
            للحماية من الطلبات الوهمية، نحتفظ لمدة قصيرة برمز مشفّر مشتق من عنوان الإنترنت الخاص بك،
            من دون العنوان نفسه.
          </p>
          <h3>من يطّلع عليها؟</h3>
          <p>
            فريق المتجر، والجهة التي توصل طلبك، ومزوّدو الاستضافة وقاعدة البيانات الذين يشغّلون الموقع
            {usesTelegram && '، وخدمة تيليغرام التي تصلنا عبرها إشعارات الطلبات'}
            {usesWhatsApp && '، وخدمة واتساب للأعمال التي تصلنا عبرها إشعارات الطلبات'}. قد تُحفظ
            البيانات على خوادم خارج المغرب.
          </p>
          <h3>المتصفّح وملفات تعريف الارتباط</h3>
          <p>
            نحفظ في متصفّحك الكمية المختارة ورقماً مؤقتاً لعرض تأكيد الطلب.
            {trackingConfigured
              ? ' ولا تعمل أدوات قياس الإعلانات إلا بعد موافقتك، ولا نرسل إليها اسمك أو هاتفك أو عنوانك.'
              : ' ولا نستخدم أدوات لتتبّعك.'}
          </p>
          <ConsentReset />
          <h3>حقوقك</h3>
          <p>
            يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها
            {contact ? ' عبر:' : ' بالتواصل معنا.'}
          </p>
          {contact && (
            <p className="contacts">
              {whatsApp && (
                <a className="text-link" href={whatsApp}>
                  واتساب
                </a>
              )}
              {store.email && (
                <a className="text-link" href={'mailto:' + store.email} dir="ltr">
                  {store.email}
                </a>
              )}
            </p>
          )}
        </section>
        {store.seller && (
          <section id="seller">
            <h2>معلومات البائع</h2>
            <p className="multiline">{store.seller}</p>
          </section>
        )}
      </main>
    </PlainPage>
  )
}
