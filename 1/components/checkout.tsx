'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react'
import { ArrowLeft, Check, LoaderCircle, MessageCircle, Trash2 } from 'lucide-react'
import { requestOrder } from '@/app/orders'
import { checkoutId, finishCheckout } from '@/lib/cart-storage'
import { canOrder, deliveryLabel, money, store, totals, whatsAppLink } from '@/lib/store'
import type { OrderErrors } from '@/lib/checkout'
import { Quantity } from './cart'
import { Turnstile } from './turnstile'

type Field = 'name' | 'phone' | 'city' | 'address' | 'notes'

function Total({ quantity }: { quantity: number }) {
  const { subtotal, total } = totals(quantity)
  if (subtotal === null || total === null) return null
  return (
    <div className="totals" aria-live="polite">
      <div>
        <span>
          {money(store.price!)} × {quantity}
        </span>
        <span>{money(subtotal)}</span>
      </div>
      <div>
        <span>التوصيل</span>
        <span>{deliveryLabel()}</span>
      </div>
      <strong>
        <span>المجموع</span>
        <span>{money(total)}</span>
      </strong>
    </div>
  )
}

export function Checkout({
  count,
  change,
  pending,
  setPending,
}: {
  count: number
  change: (n: number) => void
  pending: boolean
  setPending: (pending: boolean) => void
}) {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const busy = useRef(false)
  const [errors, setErrors] = useState<OrderErrors>({})
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const link = whatsAppLink(count)

  useEffect(() => {
    // Validation loads with the form instead of with the page.
    void import('@/lib/checkout')
    router.prefetch('/order/confirmed')
  }, [router])

  function reject(found: OrderErrors) {
    setErrors(found)
    const first = Object.keys(found)[0]
    form.current?.querySelector<HTMLElement>('[name="' + first + '"]')?.focus()
  }

  async function submit() {
    if (busy.current || !form.current) return
    busy.current = true
    setError('')
    const data = new FormData(form.current)
    try {
      const { parseOrder } = await import('@/lib/checkout')
      const { errors } = parseOrder(data)
      if (errors) return reject(errors)
      setErrors({})
      setPending(true)
      data.set('key', checkoutId())
      const result = await requestOrder(data)
      if (result.ok) {
        finishCheckout()
        router.push('/order/confirmed')
        return
      }
      setPending(false)
      setAttempt((n) => n + 1)
      setError(result.error)
      if (result.errors) setErrors(result.errors)
    } catch {
      setPending(false)
      setAttempt((n) => n + 1)
      setError('انقطع الاتصال. تحقّق من الإنترنت وأعد المحاولة، ولن يُسجَّل طلبك مرتين.')
    } finally {
      busy.current = false
    }
  }

  const field = (key: Field, label: string, props: InputHTMLAttributes<HTMLInputElement>) => {
    const shared = {
      name: key,
      'aria-invalid': !!errors[key],
      'aria-describedby': errors[key] ? key + '-error' : undefined,
      onChange: () => {
        if (errors[key]) setErrors({ ...errors, [key]: undefined })
      },
    }
    return (
      <label className={'field-' + key}>
        {label}
        {key === 'city' && store.cities.length ? (
          <select {...shared} required defaultValue="" autoComplete="address-level2">
            <option value="" disabled>
              اختر مدينتك
            </option>
            {store.cities.map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        ) : key === 'notes' ? (
          <textarea {...shared} rows={2} maxLength={props.maxLength} />
        ) : (
          <input required type="text" {...props} {...shared} />
        )}
        {errors[key] && (
          <span role="alert" id={key + '-error'}>
            {errors[key]}
          </span>
        )}
      </label>
    )
  }

  if (!canOrder())
    return (
      <div className="empty">
        <h3>الطلب عبر الموقع غير متاح حالياً</h3>
        {link ? (
          <a className="button" href={link} target="_blank" rel="noreferrer">
            <MessageCircle size={20} /> اطلب عبر واتساب
          </a>
        ) : (
          <p>نعمل على إكمال معلومات المتجر. نشكرك على اهتمامك.</p>
        )}
      </div>
    )

  return (
    <form
      ref={form}
      className="checkout"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <fieldset disabled={pending}>
        <legend className="sr-only">تفاصيل الطلب والتوصيل</legend>
        <div className="cart-line">
          <Image alt="" src="/images/slicer.webp" width={110} height={110} />
          <div>
            <h3>{store.product}</h3>
            <Quantity value={count} change={change} />
          </div>
          <button type="button" aria-label="حذف المنتج" className="icon" onClick={() => change(0)}>
            <Trash2 size={18} />
          </button>
        </div>
        <input type="hidden" value={count} name="quantity" />
        <input type="hidden" value={totals(count).total ?? ''} name="total" />
        <div className="trap" aria-hidden="true">
          <input name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="fields">
          {field('name', 'الاسم الكامل', { autoComplete: 'name', maxLength: 100 })}
          {field('phone', 'رقم الهاتف', {
            autoComplete: 'tel',
            type: 'tel',
            inputMode: 'tel',
            dir: 'ltr',
            placeholder: '06 12 34 56 78',
            maxLength: 28,
          })}
          {field('city', 'المدينة', { autoComplete: 'address-level2', maxLength: 80 })}
          {field('address', 'عنوان التوصيل', {
            autoComplete: 'street-address',
            placeholder: 'الحي، الشارع، رقم المنزل',
            maxLength: 250,
          })}
          {field('notes', 'ملاحظات (اختياري)', { maxLength: 500 })}
        </div>
        <Total quantity={count} />
        {store.cashOnDelivery && (
          <p className="cod">
            <Check size={19} />
            الدفع نقداً عند الاستلام
          </p>
        )}
        <Turnstile attempt={attempt} />
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button type="submit" className="button w-full">
          {pending ? 'جارٍ تسجيل الطلب…' : 'تأكيد الطلب'}
          {pending ? <LoaderCircle className="spin" size={19} /> : <ArrowLeft size={19} />}
        </button>
        <p className="form-note">
          نستخدم بياناتك لتأكيد الطلب وتوصيله فقط. <a href="/policies#privacy">سياسة الخصوصية</a>
        </p>
        {link && (
          <a className="whatsapp" href={link} target="_blank" rel="noreferrer">
            <MessageCircle size={20} />
            أو اطلب عبر واتساب
          </a>
        )}
      </fieldset>
    </form>
  )
}
