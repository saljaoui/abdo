import Link from 'next/link'
import { Brand } from '@/components/brand'
export default function NotFound() {
  return (
    <main className="wrap section grid justify-items-center gap-10">
      <Brand />
      <h1>لم نجد الصفحة المطلوبة</h1>
      <Link href="/" className="button">
        العودة إلى المتجر
      </Link>
    </main>
  )
}
