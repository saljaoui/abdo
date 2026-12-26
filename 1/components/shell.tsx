import Link from 'next/link'
import { ArrowUp, Mail, MessageCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { deliveryLabel, navigation, store, whatsAppLink } from '@/lib/store'
import { ConsentBanner } from './analytics'
import { Brand } from './brand'

export function DemoBanner() {
  if (!store.demo) return null
  return <p className="demo-banner">نسخة تجريبية: الثمن والتوصيل والسياسات المعروضة ليست حقيقية.</p>
}

export function Footer() {
  const link = whatsAppLink()
  return (
    <footer>
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Brand />
            {link && (
              <a className="contact-link" href={link} target="_blank" rel="noreferrer">
                <MessageCircle size={18} /> تواصل عبر واتساب
              </a>
            )}
            {store.email && (
              <a className="contact-link" href={'mailto:' + store.email}>
                <Mail size={18} /> راسلنا عبر البريد الإلكتروني
              </a>
            )}
          </div>
          <nav aria-label="روابط المتجر">
            {navigation.map(([text, url]) => (
              <a key={url} href={url}>
                {text}
              </a>
            ))}
          </nav>
          <nav aria-label="معلومات الطلب">
            <a href="/policies#delivery">التوصيل والدفع ({deliveryLabel()})</a>
            {store.returns && <a href="/policies#returns">الإرجاع والاستبدال</a>}
            <a href="/policies#privacy">سياسة الخصوصية</a>
            {store.seller && <a href="/policies#seller">معلومات البائع</a>}
          </nav>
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

/** Header and footer for pages without a cart. */
export function PlainPage({ children }: { children: ReactNode }) {
  return (
    <>
      <DemoBanner />
      <header id="top">
        <div className="wrap flex items-center justify-between">
          <Brand />
          <Link className="text-link" href="/#shop">
            العودة إلى المتجر
          </Link>
        </div>
      </header>
      {children}
      <Footer />
      <ConsentBanner />
    </>
  )
}
