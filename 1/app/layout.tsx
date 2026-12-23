import type { Metadata } from 'next'
import localFont from 'next/font/local'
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
  title,
  description,
  alternates: process.env.SITE_URL ? { canonical: process.env.SITE_URL } : undefined,
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  openGraph: {
    title,
    description,
    locale: 'ar_MA',
    type: 'website',
    images: [{ url: '/images/kitchen.webp', width: 1254, height: 1254, alt: store.product }],
  },
  robots: process.env.SITE_URL ? undefined : { index: false, follow: false },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={arabic.variable + ' ' + digits.variable}>
      <body>{children}</body>
    </html>
  )
}
