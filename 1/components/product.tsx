'use client'

import Image from 'next/image'
import { useId, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Plus,
  X,
  Truck,
  Banknote,
  PhoneCall,
} from 'lucide-react'
import { deliveryLabel, money, payment, shipping, specifications, store } from '@/lib/store'
import { Quantity, useCart } from './cart'

export function Panel({
  src,
  index,
  alt,
  sizes,
}: {
  src: 'drums' | 'steps'
  index: number
  alt: string
  sizes: string
}) {
  return (
    <div className="photo-panel">
      <Image
        src={'/images/' + src + '-' + (index + 1) + '.webp'}
        width={724}
        height={724}
        sizes={sizes}
        alt={alt}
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
            <Panel
              src="steps"
              index={step}
              alt={steps[step][2]}
              sizes="(max-width: 760px) 90vw, 42vw"
            />
          </div>
        </div>
        <div className="step-copy">
          <p className="eyebrow">طريقة الاستخدام</p>
          <h2>من المكونات إلى طبقك بسهولة</h2>
          <ol>
            {steps.map(([title, body], i) => (
              <li key={title}>
                <button aria-pressed={step === i} onClick={() => setStep(i)}>
                  <span className="step-number">{i + 1}</span>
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
function GalleryImage({ index, sizes, alt }: { index: number; sizes: string; alt?: string }) {
  const label = alt ?? photos[index]
  if (index >= 2) return <Panel src="drums" index={index - 2} alt={label} sizes={sizes} />
  const size = index === 0 ? 1024 : 1254
  return (
    <Image
      className={index === 0 ? 'cutout' : ''}
      src={index === 0 ? '/images/slicer.webp' : '/images/kitchen.webp'}
      width={size}
      height={size}
      sizes={sizes}
      alt={label}
    />
  )
}

function Gallery() {
  const [index, setIndex] = useState(0)
  const zoom = useRef<HTMLDialogElement>(null)
  const [zoomed, setZoomed] = useState(false)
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
          onClick={() => {
            setZoomed(true)
            zoom.current?.showModal()
          }}
        >
          <span className="swap block" key={index}>
            <GalleryImage index={index} sizes="(max-width: 760px) 90vw, 45vw" />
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
            <GalleryImage index={i} sizes="120px" alt="" />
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
        onClose={() => setZoomed(false)}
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
            {zoomed && <GalleryImage index={index} sizes="95vw" />}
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
        <p className="copy">قطّع الخضار وابشر الجبن بثلاث شفرات تتبدّل حسب الوصفة.</p>
        {store.price !== null && (
          <p className="price" aria-live="polite">
            {money(store.price * amount)}
          </p>
        )}
        <ul className="assurances">
          <li>
            <Truck size={20} /> التوصيل: {deliveryLabel()}
          </li>
          {store.cashOnDelivery && (
            <li>
              <Banknote size={20} /> الدفع نقداً عند الاستلام
            </li>
          )}
          <li>
            <PhoneCall size={20} /> نتصل بك لتأكيد الطلب قبل الإرسال
          </li>
        </ul>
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
            {specifications.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Accordion>
        <Accordion title="التوصيل والدفع">
          {shipping()} {payment()}
        </Accordion>
      </div>
    </section>
  )
}
