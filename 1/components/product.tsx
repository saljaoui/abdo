'use client'

import Image from 'next/image'
import { useId, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, Plus, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { store, money, shipping } from '@/lib/store'
import { Quantity, useCart } from './cart'

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={false}
      whileInView={reduced ? undefined : { y: [14, 0], opacity: [0.55, 1] }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.6, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  )
}

export function Panel({ src, index, alt }: { src: 'drums' | 'steps'; index: number; alt: string }) {
  return (
    <div className="photo-panel">
      <Image
        src={'/images/' + src + '.webp'}
        width={2172}
        height={724}
        unoptimized
        alt={alt}
        style={{ left: -100 * index + '%' }}
      />
    </div>
  )
}

const steps = [
  [
    'ركّب الشفرة',
    'اختر الشفرة المناسبة وأدخلها من الفتحة الأمامية.',
    'تركيب شفرة في الفتحة الأمامية',
  ],
  [
    'أضف المكونات',
    'ضع قطعة الخضار في الفتحة العلوية بعد تقطيعها بحجم مناسب.',
    'وضع الخيار في الفتحة العلوية',
  ],
  [
    'أدر المقبض',
    'ضع صحناً تحت الفتحة الأمامية وأدر المقبض لتتساقط الخضار في الصحن.',
    'تدوير المقبض البرتقالي باليد',
  ],
]
export function HowItWorks() {
  const [step, setStep] = useState(0)
  return (
    <section className="how" id="how-it-works">
      <div className="wrap split section">
        <div className="step-photo" aria-live="polite">
          <div key={step} className="swap">
            <Panel src="steps" index={step} alt={steps[step][2]} />
          </div>
        </div>
        <div className="step-copy">
          <p className="eyebrow">طريقة الاستخدام</p>
          <h2>من المكونات إلى طبقك بسهولة</h2>
          <ol>
            {steps.map(([title, body], i) => (
              <li key={title}>
                <button aria-pressed={step === i} onClick={() => setStep(i)}>
                  <span className="step-number">{['١', '٢', '٣'][i]}</span>
                  <span>{title}</span>
                  <ArrowLeft size={21} />
                </button>
                <div className="fold" aria-hidden={i !== step}>
                  <div>
                    <p>{body}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export function Accordion({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="accordion">
      <h3>
        <button aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {title}
          <Plus size={19} />
        </button>
      </h3>
      <div id={id} className="fold" aria-hidden={!open} inert={!open}>
        <div>
          <div className="answer">{children}</div>
        </div>
      </div>
    </div>
  )
}

const photos = [
  'القطّاعة مع الشفرات الثلاث',
  'القطّاعة أثناء تحضير السلطة',
  'شفرة التقطيع مع الخيار',
  'شفرة البشر الخشن مع الجزر',
  'شفرة البشر الناعم مع الجبن',
]
function GalleryImage({ index }: { index: number }) {
  if (index >= 2) return <Panel src="drums" index={index - 2} alt={photos[index]} />
  const size = index === 0 ? 1024 : 1254
  return (
    <Image
      className={index === 0 ? 'cutout' : ''}
      src={index === 0 ? '/images/slicer.webp' : '/images/kitchen.webp'}
      width={size}
      height={size}
      alt={photos[index]}
      unoptimized
    />
  )
}

function Gallery() {
  const [index, setIndex] = useState(0)
  const zoom = useRef<HTMLDialogElement>(null)
  const start = useRef(0)
  function move(amount: number) {
    setIndex((current) => (current + amount + photos.length) % photos.length)
  }
  const events = {
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight') move(-1)
      if (e.key === 'ArrowLeft') move(1)
    },
    onTouchStart: (e: React.TouchEvent) => {
      start.current = e.touches[0].clientX
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const dx = e.changedTouches[0].clientX - start.current
      if (Math.abs(dx) > 45) move(dx > 0 ? 1 : -1)
    },
  }
  const arrows = (
    <>
      <button className="icon prev" aria-label="الصورة السابقة" onClick={() => move(-1)}>
        <ChevronRight size={21} />
      </button>
      <button className="icon next" aria-label="الصورة التالية" onClick={() => move(1)}>
        <ChevronLeft size={21} />
      </button>
    </>
  )
  return (
    <div className="gallery" role="group" aria-label="صور المنتج" {...events}>
      <div className="gallery-main">
        <button
          className="w-full zoom"
          aria-label={'تكبير صورة ' + photos[index]}
          onClick={() => zoom.current?.showModal()}
        >
          <span className="swap block" key={index}>
            <GalleryImage index={index} />
          </span>
          <Maximize2 size={18} className="expand" />
        </button>
        {arrows}
      </div>
      <div className="thumbnails grid grid-cols-5 gap-2">
        {photos.map((title, i) => (
          <button
            aria-label={'عرض صورة ' + title}
            key={title}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            <GalleryImage index={i} />
          </button>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">
        {photos[index]}
      </span>
      <dialog
        className="lightbox"
        ref={zoom}
        aria-label="صورة مكبّرة للمنتج"
        onClick={(e) => {
          if (e.target === e.currentTarget) zoom.current?.close()
        }}
      >
        <div>
          <button
            className="icon close"
            aria-label="إغلاق الصورة المكبّرة"
            onClick={() => zoom.current?.close()}
          >
            <X />
          </button>
          <div key={index} className="swap">
            <GalleryImage index={index} />
          </div>
          {arrows}
        </div>
      </dialog>
    </div>
  )
}

export function Purchase() {
  const { buy, count } = useCart()
  const [quantity, setQuantity] = useState<number | null>(null)
  const amount = quantity ?? (count || 1)
  return (
    <section className="wrap section split purchase" id="shop">
      <Gallery />
      <div className="purchase-info">
        <p className="eyebrow">تفاصيل المنتج</p>
        <h2>{store.product}</h2>
        {store.price !== null && (
          <p className="price" aria-live="polite">
            {money(store.price * amount)}
          </p>
        )}
        <p className="copy">قطّع الخضار وابشر الجبن بثلاث شفرات تتبدّل حسب الوصفة.</p>
        <div id="purchase-actions">
          <Quantity value={amount} change={setQuantity} />
          <button
            className="button"
            onClick={() => {
              buy(amount)
              setQuantity(null)
            }}
          >
            اطلب الآن
            <ArrowLeft size={19} />
          </button>
        </div>
        <Accordion title="ماذا تتضمن العلبة؟">{store.included}</Accordion>
        <Accordion title="مواصفات القطّاعة">
          <dl>
            <div>
              <dt>طريقة التشغيل</dt>
              <dd>مقبض دوّار يدوي</dd>
            </div>
            <div>
              <dt>عدد الشفرات</dt>
              <dd>ثلاث شفرات قابلة للتبديل</dd>
            </div>
            <div>
              <dt>اللون</dt>
              <dd>فحمي بلمسات برتقالية</dd>
            </div>
          </dl>
        </Accordion>
        <Accordion title="التوصيل والدفع">
          {shipping()}{' '}
          {store.cashOnDelivery ? 'الدفع نقداً عند الاستلام.' : 'نؤكد معك طريقة الدفع عند التواصل.'}
        </Accordion>
      </div>
    </section>
  )
}
