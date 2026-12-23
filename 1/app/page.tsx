import Image from 'next/image'
import {
  ArrowLeft,
  ArrowUp,
  CirclePlay,
  Leaf,
  RefreshCw,
  PlugZap,
  Layers,
  MessageCircle,
} from 'lucide-react'
import { Brand } from '@/components/brand'
import { OrderButton, Storefront } from '@/components/cart'
import { Accordion, HowItWorks, Panel, Purchase, Reveal } from '@/components/product'
import { navigation, store, whatsAppLink, shipping, money } from '@/lib/store'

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
          <p className="eyebrow">قطّاعة ومبشرة يدوية ٣ في ١</p>
          <h1 id="headline">
            حضّر أطباقك <em>بسهولة،</em>
            <br /> واستمتع بكل لحظة
            <br /> في المطبخ.
          </h1>
          <p className="dek">
            قطّع وابشر مكوناتك المفضلة بسهولة باستخدام أداة واحدة بتصميم عملي وأنيق.
          </p>
          {store.price !== null && <p className="price">{money(store.price)}</p>}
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
            preload
            unoptimized
          />
          <div className="product-shot">
            <span className="contact base-shadow" />
            <span className="contact drum-shadow" />
            <Image
              src="/images/slicer.webp"
              width={1024}
              height={1024}
              preload
              unoptimized
              alt="قطّاعة فورما بلون فحمي ومقبض برتقالي، وإلى جانبها الشفرات الأسطوانية الثلاث"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

const benefits = [
  [Layers, '٣ شفرات مختلفة', 'للتقطيع والبشر'],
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
        <Reveal className="section-heading">
          <div>
            <p className="eyebrow">الشفرات القابلة للتبديل</p>
            <h2>ثلاث شفرات، خيارات أكثر</h2>
          </div>
          <a className="text-link" href="#how-it-works">
            كيف أبدّل الشفرة؟ <ArrowLeft size={18} />
          </a>
        </Reveal>
        <div className="drum-grid">
          {drums.map(([title, caption, alt], i) => (
            <Reveal key={title} delay={i * 0.08}>
              <Panel src="drums" index={i} alt={alt} />
              <div className="drum-caption">
                <h3>{title}</h3>
                <p>{caption}</p>
              </div>
            </Reveal>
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
          unoptimized
          width={1254}
          height={1254}
        />
      </div>
      <Reveal className="intro-text">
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
      </Reveal>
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
          اضغط على «اطلب الآن»، واختر الكمية وأدخل بيانات التوصيل، ثم اضغط على «تأكيد الطلب». لا
          تحتاج إلى حساب.
        </Accordion>
        <Accordion title="ما تكلفة التوصيل وكيف أدفع؟">
          {shipping()}{' '}
          {store.cashOnDelivery
            ? 'يمكنك الدفع نقداً عند الاستلام.'
            : 'نتفق معك على طريقة الدفع عند التواصل معك.'}
        </Accordion>
        {store.returns && <Accordion title="كيف أرجع المنتج؟">{store.returns}</Accordion>}
      </div>
    </section>
  )
}

function Footer() {
  const link = whatsAppLink(1)
  return (
    <footer>
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Brand />
            {store.email && (
              <a className="contact-link" href={'mailto:' + store.email}>
                راسلنا عبر البريد الإلكتروني
              </a>
            )}
            {link && (
              <a className="contact-link" href={link}>
                <MessageCircle size={18} /> تواصل عبر واتساب
              </a>
            )}
          </div>
          <nav aria-label="روابط المتجر">
            {navigation.map(([text, url]) => (
              <a key={url} href={url}>
                {text}
              </a>
            ))}
            <a href="#shop">تفاصيل المنتج</a>
          </nav>
          <div>
            <Accordion title="التوصيل">{shipping()}</Accordion>
            {store.returns && <Accordion title="سياسة الإرجاع">{store.returns}</Accordion>}
            <Accordion title="سياسة الخصوصية">{store.privacy}</Accordion>
          </div>
        </div>
        <div className="footer-end flex items-center justify-between">
          <span>
            © {store.brand} {new Date().getFullYear()}
          </span>
          <a href="#top">
            العودة للأعلى <ArrowUp size={16} />
          </a>
        </div>
      </div>
    </footer>
  )
}

export default function Home() {
  return (
    <Storefront>
      <main id="main">
        <Hero />
        <Benefits />
        <Introduction />
        <Features />
        <HowItWorks />
        <Purchase />
        <FAQ />
      </main>
      <Footer />
    </Storefront>
  )
}
