import Link from 'next/link'
import { store } from '@/lib/store'
export function Brand() {
  return (
    <Link href="/#top" className="brand" aria-label={store.brand + '، الصفحة الرئيسية'}>
      <svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
        <path d="M2 36V20C2 10 9 3 20 3h3L2 36Z" />
        <path d="M6 37 27 3c4 0 8 2 10 5L19 37z" />
        <path d="M23 37 38 13v5c0 11-6 18-15 19Z" />
      </svg>
      {store.brand}
    </Link>
  )
}
