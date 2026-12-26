import type { Metadata } from 'next'
import Image from 'next/image'
import { ArrowLeft, CirclePlay, Leaf, RefreshCw, PlugZap, Layers } from 'lucide-react'
import { ConsentBanner, TrackView } from '@/components/analytics'
import { OrderButton, Storefront } from '@/components/cart'
import { Accordion, HowItWorks, Panel, Purchase } from '@/components/product'
import { DemoBanner, Footer } from '@/components/shell'
import { indexable, siteUrl } from '@/lib/site'
import { deliveryLabel, money, payment, shipping, store } from '@/lib/store'

// Time allowed for the order action, including the notification sent after the response.
export const maxDuration = 30
export const metadata: Metadata = { alternates: { canonical: siteUrl ? '/' : undefined } }

const drums = [
  ['شرائح رقيقة', 'للخيار والبطاطس والكوسة', 'شفرة التقطيع بجانب شرائح الخيار'],
  ['بشر خشن', 'للجزر والملفوف في السلطات', 'شفرة البشر الخشن بجانب الجزر المبشور'],
  ['بشر ناعم', 'للجبن فوق المعكرونة والبيتزا', 'شفرة البشر الناعم بجانب الجبن المبشور'],
]

function Hero() {
  return (
    <section className="hero" aria-labelledby="headline">
      <div className="hero-stage">
        <div className="hero-copy">
          <p className="eyebrow">قطّاعة ومبشرة يدوية 3 في 1</p>
          <h1 id="headline">
            حضّر أطباقك <em>بسهولة،</em>
            <br /> واستمتع بكل لحظة
            <br /> في المطبخ.
          </h1>
          <p className="dek">
            قطّع وابشر مكوناتك المفضلة بسهولة باستخدام أداة واحدة بتصميم عملي وأنيق.
          </p>
          {store.price !== null && (
            <p className="hero-price">
              <strong>{money(store.price)}</strong>
              <span>
                التوصيل: {deliveryLabel()}
                {store.cashOnDelivery && ' · الدفع عند الاستلام'}
              </span>
            </p>
          )}
          <div className="hero-actions flex items-center">
            <OrderButton />
            <a className="watch" href="#how-it-works">
              <CirclePlay size={28} strokeWidth={1.5} />
              اكتشف طريقة الاستخدام
            </a>
          </div>
        </div>
        <div className="hero-scene">
          <Image
            className="counter"
            src="/images/olive-counter.webp"
            alt=""
            width={1536}
            height={1024}
            sizes="(max-width: 760px) 100vw, 71vw"
            preload
            fetchPriority="high"
          />
          <div className="product-shot">
            <span className="contact base-shadow" />
            <span className="contact drum-shadow" />
            <Image
              src="/images/slicer.webp"
              width={1024}
              height={1024}
              sizes="(max-width: 760px) 88vw, 50vw"
              preload
              fetchPriority="high"
              alt="قطّاعة فورما بلون فحمي ومقبض برتقالي، وإلى جانبها الشفرات الأسطوانية الثلاث"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

const benefits = [
  [Layers, '3 شفرات مختلفة', 'للتقطيع والبشر'],
  [RefreshCw, 'تبديل سهل', 'من شفرة إلى أخرى'],
  [PlugZap, 'تشغيل يدوي', 'من دون كهرباء'],
  [Leaf, 'تحضير يومي', 'لسلطات وأطباق طازجة'],
] as const
function Benefits() {
  return (
    <ul className="benefits wrap" aria-label="مزايا القطّاعة">
      {benefits.map(([Icon, title, detail]) => (
        <li key={title}>
          <Icon size={38} strokeWidth={1.55} aria-hidden="true" />
          <div>
            <strong>{title}</strong>
            <p>{detail}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Features() {
  return (
    <section className="features section" id="features">
      <div className="wrap">
        <div className="section-heading reveal">
          <div>
            <p className="eyebrow">الشفرات القابلة للتبديل</p>
            <h2>ثلاث شفرات، خيارات أكثر</h2>
          </div>
          <a className="text-link" href="#how-it-works">
            كيف أبدّل الشفرة؟ <ArrowLeft size={18} />
          </a>
        </div>
        <div className="drum-grid">
          {drums.map(([title, caption, alt], i) => (
            <div key={title} className="reveal">
              <Panel src="drums" index={i} alt={alt} sizes="(max-width: 760px) 42vw, 30vw" />
              <div className="drum-caption">
                <h3>{title}</h3>
                <p>{caption}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Introduction() {
  return (
    <section className="intro" id="product">
      <div className="lifestyle">
        <Image
          src="/images/kitchen.webp"
          alt="شرائح خيار تتساقط من قطّاعة فورما في صحن سلطة على سطح المطبخ"
          sizes="(max-width: 760px) 100vw, 50vw"
          width={1254}
          height={1254}
        />
      </div>
      <div className="intro-text reveal">
        <p className="eyebrow">فورما في مطبخك</p>
        <h2>
          أداة واحدة،
          <br />
          استخدامات متعددة
        </h2>
        <p className="copy">
          لتحضير سلطة ملوّنة، ابدأ بشرائح الخيار، ثم بدّل الشفرة وابشر الجزر في الصحن نفسه. كلّ ما
          تحتاجه هو بضع لفّات للمقبض.
        </p>
        <a className="text-link" href="#shop">
          اكتشف تفاصيل القطّاعة <ArrowLeft size={20} />
        </a>
      </div>
    </section>
  )
}

function FAQ() {
  return (
    <section className="wrap section faq" id="faq">
      <div>
        <p className="eyebrow">قبل الطلب</p>
        <h2>أسئلة شائعة</h2>
      </div>
      <div>
        <Accordion title="ما الفرق بين الشفرات الثلاث؟">
          شفرة التقطيع تعطيك شرائح رقيقة، وشفرة البشر الخشن مناسبة للجزر في السلطة، أمّا الشفرة
          الناعمة فتمنحك جبناً مبشوراً ناعماً.
        </Accordion>
        <Accordion title="هل الشفرات الثلاث مرفقة مع القطّاعة؟">
          نعم، تأتي القطّاعة مع شفرات التقطيع والبشر الخشن والبشر الناعم.
        </Accordion>
        <Accordion title="هل تحتاج القطّاعة إلى الكهرباء؟">
          لا، تعمل يدوياً. يكفي أن تدير المقبض لتدور الشفرة.
        </Accordion>
        <Accordion title="كيف أطلب القطّاعة؟">
          اضغط على «اطلب الآن»، واختر الكمية وأدخل اسمك وهاتفك وعنوانك، ثم اضغط على «تأكيد الطلب».
          لا تحتاج إلى حساب، ونتصل بك لتأكيد التفاصيل قبل الإرسال.
        </Accordion>
        <Accordion title="ما تكلفة التوصيل وكيف أدفع؟">
          {shipping()} {payment()}
        </Accordion>
        {store.returns && <Accordion title="كيف أرجع المنتج؟">{store.returns}</Accordion>}
      </div>
    </section>
  )
}

const orderSteps = [
  ['املأ بياناتك', 'الاسم والهاتف والمدينة والعنوان، من دون إنشاء حساب.'],
  ['نتصل بك للتأكيد', 'نراجع معك العنوان والكمية قبل إرسال الطلب.'],
  [
    'تتوصّل بطلبك',
    store.cashOnDelivery ? 'تدفع نقداً عند الاستلام.' : 'بطريقة الدفع التي اتفقنا عليها.',
  ],
]
function Ordering() {
  return (
    <section className="ordering section" aria-labelledby="ordering-title">
      <div className="wrap">
        <p className="eyebrow">طلب بسيط وواضح</p>
        <h2 id="ordering-title">كيف يصلك طلبك؟</h2>
        <ol>
          {orderSteps.map(([title, body], i) => (
            <li key={title}>
              <span className="step-number">{i + 1}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** Only facts shown on the page. No rating or review is claimed. */
function StructuredData() {
  if (!indexable || !siteUrl || store.price === null) return null
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: store.product,
    description: store.included,
    image: ['slicer.webp', 'kitchen.webp'].map((file) => siteUrl + '/images/' + file),
    brand: { '@type': 'Brand', name: store.brand },
    offers: {
      '@type': 'Offer',
      url: siteUrl,
      price: (store.price / 100).toFixed(2),
      priceCurrency: store.currency,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      ...(store.delivery !== null && {
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: (store.delivery / 100).toFixed(2),
            currency: store.currency,
          },
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'MA' },
        },
      }),
    },
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

export default function Home() {
  return (
    <>
      <StructuredData />
      <DemoBanner />
      <Storefront>
        <main id="main">
          <Hero />
          <Benefits />
          <Introduction />
          <Features />
          <HowItWorks />
          <Purchase />
          <Ordering />
          <FAQ />
        </main>
        <Footer />
      </Storefront>
      <ConsentBanner />
      <TrackView />
    </>
  )
}
