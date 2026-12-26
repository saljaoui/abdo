'use client'

import { useRef } from 'react'
import { ArrowLeft, Menu, X } from 'lucide-react'
import { navigation } from '@/lib/store'
import { Brand } from './brand'
import { Bag, OrderButton } from './cart'

export function Header() {
  const menu = useRef<HTMLDialogElement>(null)
  const close = () => menu.current?.close()
  const links = navigation.map(([name, href]) => (
    <a key={href} href={href} onClick={close}>
      {name}
    </a>
  ))
  return (
    <>
      <a className="skip" href="#main">
        انتقل إلى المحتوى
      </a>
      <span id="top" />
      <header className="sticky-header">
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
          if (e.currentTarget === e.target) close()
        }}
      >
        <div className="drawer-inner">
          <div className="drawer-title">
            <span>القائمة</span>
            <button className="icon" aria-label="إغلاق القائمة" onClick={close}>
              <X />
            </button>
          </div>
          <nav aria-label="التصفّح">{links}</nav>
          <a className="button" href="#shop" onClick={close}>
            تفاصيل المنتج <ArrowLeft size={18} />
          </a>
        </div>
      </dialog>
    </>
  )
}
