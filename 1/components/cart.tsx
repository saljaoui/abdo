'use client'

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react'
import {
  ArrowLeft,
  Check,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react'
import Image from 'next/image'
import { Brand } from './brand'
import {
  maxQuantity,
  money,
  navigation,
  store,
  totals,
  validQuantity,
  whatsAppLink,
} from '@/lib/store'
import { fields, validate } from '@/lib/checkout'
import { requestOrder } from '@/app/orders'

const Cart = createContext<{ count: number; buy: (amount?: number) => void; open: () => void }>({
  count: 0,
  buy: () => {},
  open: () => {},
})
export const useCart = () => useContext(Cart)

export function Quantity({ value, change }: { value: number; change: (value: number) => void }) {
  return (
    <div className="quantity" role="group" aria-label="الكمية">
      <button
        type="button"
        disabled={value <= 1}
        aria-label="إنقاص الكمية"
        onClick={() => change(value - 1)}
      >
        <Minus size={17} />
      </button>
      <output>{value}</output>
      <button
        type="button"
        disabled={value >= maxQuantity}
        aria-label="زيادة الكمية"
        onClick={() => change(value + 1)}
      >
        <Plus size={17} />
      </button>
    </div>
  )
}

function Bag() {
  const { count, open } = useCart()
  return (
    <button className="bag" aria-label={'فتح السلة، الكمية ' + count} onClick={open}>
      <ShoppingBag size={25} strokeWidth={1.65} />
      <span>{count}</span>
    </button>
  )
}
export function OrderButton({ className = '' }: { className?: string }) {
  const { buy } = useCart()
  return (
    <button className={'button ' + className} onClick={() => buy()}>
      اطلب الآن <ArrowLeft size={20} />
    </button>
  )
}

function Header() {
  const menu = useRef<HTMLDialogElement>(null)
  const links = navigation.map(([name, href]) => (
    <a key={href} href={href} onClick={() => menu.current?.close()}>
      {name}
    </a>
  ))
  return (
    <>
      <a className="skip" href="#main">
        انتقل إلى المحتوى
      </a>
      <header id="top">
        <div className="wrap flex items-center justify-between">
          <Brand />
          <nav className="main-nav" aria-label="القائمة الرئيسية">
            {links}
          </nav>
          <div className="header-actions flex items-center">
            <Bag />
            <OrderButton className="header-shop" />
            <button
              className="nav-toggle"
              aria-label="فتح القائمة"
              onClick={() => menu.current?.showModal()}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <dialog
        className="drawer menu"
        ref={menu}
        aria-label="القائمة"
        onClick={(e) => {
          if (e.currentTarget === e.target) menu.current?.close()
        }}
      >
        <div className="drawer-inner">
          <div className="drawer-title">
            <span>القائمة</span>
            <button
              className="icon"
              aria-label="إغلاق القائمة"
              onClick={() => menu.current?.close()}
            >
              <X />
            </button>
          </div>
          <nav aria-label="التصفّح">{links}</nav>
          <a className="button" href="#shop" onClick={() => menu.current?.close()}>
            تفاصيل المنتج <ArrowLeft size={18} />
          </a>
        </div>
      </dialog>
    </>
  )
}

function MobilePurchase() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const hero = document.querySelector('.hero-actions')!
    const purchase = document.getElementById('purchase-actions')!
    const update = () => {
      const { top, bottom } = purchase.getBoundingClientRect()
      setVisible(
        hero.getBoundingClientRect().bottom < 0 && (top > window.innerHeight || bottom < 0),
      )
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return (
    <div className={'mobile-purchase ' + (visible ? 'visible-bar' : '')} inert={!visible}>
      <Bag />
      {store.price !== null && <strong>{money(store.price)}</strong>}
      <OrderButton />
    </div>
  )
}

function Total({ quantity }: { quantity: number }) {
  const { subtotal, total, delivery } = totals(quantity)
  return (
    <div className="totals" aria-live="polite">
      {subtotal !== null && (
        <div>
          <span>ثمن المنتجات</span>
          <span>{money(subtotal)}</span>
        </div>
      )}
      <div>
        <span>التوصيل</span>
        <span>{delivery === null ? 'عند التواصل' : money(delivery)}</span>
      </div>
      <strong>
        <span>المجموع</span>
        <span>{total === null ? 'بعد التأكيد' : money(total)}</span>
      </strong>
      {total === null && (
        <p>
          {subtotal === null
            ? 'نؤكد معك المجموع بالدرهم المغربي قبل اعتماد طلبك.'
            : 'نؤكد معك تكلفة التوصيل والمجموع قبل اعتماد طلبك.'}
        </p>
      )}
    </div>
  )
}

function Checkout({
  count,
  change,
  pending,
  submit,
  error,
}: {
  count: number
  change: (n: number) => void
  pending: boolean
  submit: (data: FormData) => void
  error: string
}) {
  const [errors, setErrors] = useState<ReturnType<typeof validate>['errors']>({})
  const link = whatsAppLink(count)
  return (
    <form
      className="checkout"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (pending) return
        const form = e.currentTarget
        const data = new FormData(form)
        const { errors } = validate(data)
        setErrors(errors)
        const invalid = Object.keys(errors)[0]
        if (invalid) {
          form.querySelector<HTMLInputElement>('[name="' + invalid + '"]')?.focus()
          return
        }
        submit(data)
      }}
    >
      <fieldset disabled={pending}>
        <legend className="sr-only">تفاصيل الطلب والتوصيل</legend>
        <div className="cart-line">
          <Image alt="" src="/images/slicer.webp" width={110} height={110} unoptimized />
          <div>
            <h3>{store.product}</h3>
            <div className="flex items-center gap-3">
              <span>الكمية</span>
              <Quantity value={count} change={change} />
            </div>
          </div>
          <button type="button" aria-label="حذف المنتج" className="icon" onClick={() => change(0)}>
            <Trash2 size={18} />
          </button>
        </div>
        <input type="hidden" value={count} name="quantity" />
        <div className="fields">
          {fields.map(({ key, label, autoComplete, max }) => (
            <label key={key}>
              {label}
              <input
                name={key}
                autoComplete={autoComplete}
                required
                maxLength={max}
                type={key === 'phone' ? 'tel' : 'text'}
                dir={key === 'phone' ? 'ltr' : 'rtl'}
                aria-invalid={!!errors[key]}
                aria-describedby={errors[key] ? key + '-error' : undefined}
                onChange={() => {
                  if (errors[key]) setErrors({ ...errors, [key]: undefined })
                }}
              />
              {errors[key] && (
                <span role="alert" id={key + '-error'}>
                  {errors[key]}
                </span>
              )}
            </label>
          ))}
        </div>
        {store.cashOnDelivery && (
          <p className="cod">
            <Check size={19} />
            الدفع نقداً عند الاستلام
          </p>
        )}
        <Total quantity={count} />
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="button w-full">
          {pending ? 'جارٍ تأكيد الطلب…' : 'تأكيد الطلب'}
          <ArrowLeft size={19} />
        </button>
        {link && (
          <a className="whatsapp" href={link} target="_blank" rel="noreferrer">
            <MessageCircle size={20} />
            اطلب عبر واتساب
          </a>
        )}
      </fieldset>
    </form>
  )
}

const cartKey = 'rotary-slicer:quantity'
function readCart() {
  try {
    const saved = Number(localStorage.getItem(cartKey))
    return validQuantity(saved) ? saved : 0
  } catch {
    return 0
  }
}

export function Storefront({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')
  const [pending, startTransition] = useTransition()
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    function restore() {
      setCount(readCart())
    }
    restore()
    window.addEventListener('storage', restore)
    return () => window.removeEventListener('storage', restore)
  }, [])
  useEffect(() => {
    if (reference && dialog.current?.open) title.current?.focus()
  }, [reference])
  function change(value: number) {
    setCount(value)
    try {
      localStorage.setItem(cartKey, String(value))
    } catch {
      /* In-memory fallback. */
    }
  }
  function open() {
    setReference('')
    setError('')
    dialog.current?.showModal()
    if (dialog.current) dialog.current.scrollTop = 0
  }
  function buy(amount = count || 1) {
    change(amount)
    open()
  }
  function submit(data: FormData) {
    setError('')
    startTransition(async () => {
      try {
        const result = await requestOrder(data)
        if (result.id) {
          setReference(result.id.slice(0, 8).toUpperCase())
          change(0)
        } else setError(result.error || 'تعذّر تسجيل الطلب.')
      } catch {
        setError('انقطع الاتصال. تحقّق من الإنترنت وأعد المحاولة.')
      }
    })
  }
  const close = () => {
    if (!pending) dialog.current?.close()
  }
  return (
    <Cart.Provider value={{ count, buy, open }}>
      <Header />
      {children}
      <MobilePurchase />
      <dialog
        ref={dialog}
        className="drawer"
        aria-labelledby="cart-heading"
        onCancel={(e) => {
          if (pending) e.preventDefault()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close()
        }}
      >
        <div className="drawer-inner">
          <div className="drawer-title">
            <h2 id="cart-heading" tabIndex={-1} ref={title}>
              {reference ? 'تم استلام طلبك' : count ? 'إتمام الطلب' : 'سلّة المشتريات'}
            </h2>
            <button className="icon" disabled={pending} aria-label="إغلاق السلة" onClick={close}>
              <X />
            </button>
          </div>
          {reference ? (
            <div role="status" className="empty">
              <Check size={42} />
              <h3>شكراً لك!</h3>
              <p>
                رقم طلبك <bdi dir="ltr">{reference}</bdi>
              </p>
              <p>سنتواصل معك لتأكيد تفاصيل الطلب والتوصيل. لم تدفع أي مبلغ بعد.</p>
              <button className="button" onClick={close}>
                العودة إلى المتجر
              </button>
            </div>
          ) : count === 0 ? (
            <div className="empty">
              <ShoppingBag size={44} strokeWidth={1.4} />
              <h3>سلّتك فارغة</h3>
              <button className="button" onClick={() => buy(1)}>
                أضف القطّاعة إلى السلة <ArrowLeft size={18} />
              </button>
            </div>
          ) : (
            <Checkout
              count={count}
              change={change}
              pending={pending}
              error={error}
              submit={submit}
            />
          )}
        </div>
      </dialog>
    </Cart.Provider>
  )
}
