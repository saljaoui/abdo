import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { indexable, siteUrl } from '@/lib/site'
import { store } from '@/lib/store'
import './globals.css'

const arabic = localFont({
  src: '../node_modules/@fontsource-variable/alexandria/files/alexandria-arabic-wght-normal.woff2',
  weight: '100 900',
  variable: '--alexandria',
  display: 'swap',
})
const digits = localFont({
  src: '../node_modules/@fontsource-variable/alexandria/files/alexandria-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--digits',
  display: 'swap',
})

const title = store.brand + ' | قطّاعة ومبشرة يدوية بثلاث شفرات'
const description =
  'قطّع الخضار إلى شرائح، وابشر الجزر والجبن بثلاث شفرات قابلة للتبديل. اكتشف قطّاعة فورما اليدوية واطلبها مباشرة من دون حساب.'
export const metadata: Metadata = {
  title: { default: title, template: '%s | ' + store.brand },
  description,
  metadataBase: new URL(siteUrl ?? 'http://localhost:3000'),
  applicationName: store.brand,
  formatDetection: { telephone: false },
  openGraph: {
    title,
    description,
    siteName: store.brand,
    locale: 'ar_MA',
    type: 'website',
    images: [{ url: '/images/share.jpg', width: 1200, height: 630, alt: store.product }],
  },
  twitter: { card: 'summary_large_image' },
  robots: indexable ? undefined : { index: false, follow: false },
}
export const viewport: Viewport = { themeColor: '#faf7f2' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={arabic.variable + ' ' + digits.variable}>
      <body>{children}</body>
    </html>
  )
}
