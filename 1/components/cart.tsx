'use client'

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { ArrowLeft, Minus, Plus, ShoppingBag, X } from 'lucide-react'
import { maxQuantity, money, store, totals, validQuantity } from '@/lib/store'
import { track } from '@/lib/analytics'
import { cartKey } from '@/lib/cart-storage'
import { Checkout } from './checkout'
import { Header } from './header'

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

export function Bag() {
  const { count, open } = useCart()
  return (
    <button className="bag" aria-label={'فتح السلة، الكمية ' + count} onClick={open}>
      <ShoppingBag size={25} strokeWidth={1.65} />
      {count > 0 && <span>{count}</span>}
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

/** Appears once the main order buttons have scrolled out of view. */
function MobilePurchase() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const watched = document.querySelectorAll('.hero-actions, #purchase-actions')
    const onScreen = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) onScreen.add(target)
        else onScreen.delete(target)
      setVisible(onScreen.size === 0)
    })
    watched.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [])
  return (
    <div className={'mobile-purchase ' + (visible ? 'visible-bar' : '')} inert={!visible}>
      {store.price !== null && (
        <p>
          <strong>{money(store.price)}</strong>
          {store.cashOnDelivery && <span>الدفع عند الاستلام</span>}
        </p>
      )}
      <OrderButton />
    </div>
  )
}

// The quantity lives in localStorage so that it survives reloads and is shared between tabs.
let memory: number | null = null
const listeners = new Set<() => void>()
function readCart() {
  if (memory !== null) return memory
  try {
    const saved = Number(localStorage.getItem(cartKey))
    return validQuantity(saved) ? saved : 0
  } catch {
    return 0
  }
}
function writeCart(value: number) {
  try {
    localStorage.setItem(cartKey, String(value))
  } catch {
    memory = value
  }
  listeners.forEach((listener) => listener())
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function Storefront({ children }: { children: ReactNode }) {
  const count = useSyncExternalStore(subscribe, readCart, () => 0)
  const [pending, setPending] = useState(false)
  const [opened, setOpened] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  function show(quantity: number) {
    setOpened(true)
    dialog.current?.showModal()
    if (dialog.current) dialog.current.scrollTop = 0
    if (quantity)
      track('checkout', { quantity, value: totals(quantity).subtotal, once: 'checkout' })
  }
  function buy(amount = count || 1) {
    writeCart(amount)
    show(amount)
  }
  const close = () => {
    if (!pending) dialog.current?.close()
  }
  return (
    <Cart.Provider value={{ count, buy, open: () => show(count) }}>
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
            <h2 id="cart-heading">{count ? 'إتمام الطلب' : 'سلّة المشتريات'}</h2>
            <button className="icon" disabled={pending} aria-label="إغلاق السلة" onClick={close}>
              <X />
            </button>
          </div>
          {count === 0 ? (
            <div className="empty">
              <ShoppingBag size={44} strokeWidth={1.4} />
              <h3>سلّتك فارغة</h3>
              <button className="button" onClick={() => buy(1)}>
                أضف القطّاعة إلى السلة <ArrowLeft size={18} />
              </button>
            </div>
          ) : (
            opened && (
              <Checkout
                count={count}
                change={writeCart}
                pending={pending}
                setPending={setPending}
              />
            )
          )}
        </div>
      </dialog>
    </Cart.Provider>
  )
}
