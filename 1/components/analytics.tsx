'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { onConsentChange, readConsent, saveConsent, track } from '@/lib/analytics'
import { store } from '@/lib/store'
import { trackingConfigured } from '@/lib/tracking-config'

const useConsent = () =>
  useSyncExternalStore(onConsentChange, readConsent, () => 'pending' as const)

export function ConsentBanner() {
  const consent = useConsent()
  if (!trackingConfigured || consent !== null) return null
  return (
    <section className="consent" aria-label="ملفات تعريف الارتباط">
      <p>
        نودّ استخدام أدوات قياس لمعرفة أداء إعلاناتنا وتحسين المتجر. لا نشارك معها اسمك أو هاتفك أو
        عنوانك. <a href="/policies#privacy">التفاصيل</a>
      </p>
      <div>
        <button className="button small" onClick={() => saveConsent('yes')}>
          أوافق
        </button>
        <button className="button small quiet" onClick={() => saveConsent('no')}>
          لا، شكراً
        </button>
      </div>
    </section>
  )
}

export function ConsentReset() {
  if (!trackingConfigured) return null
  return (
    <button
      className="text-link"
      onClick={() => {
        saveConsent(null)
        // Trackers that already started only stop with a fresh page.
        location.reload()
      }}
    >
      تغيير اختيار ملفات تعريف الارتباط
    </button>
  )
}

export function TrackView() {
  const consent = useConsent()
  useEffect(() => {
    if (consent === 'yes') track('view', { quantity: 1, value: store.price, once: 'view' })
  }, [consent])
  return null
}

/** Counts a placed order once, however often the confirmation page is opened. */
export function TrackOrder(props: { reference: string; quantity: number; value: number }) {
  const { reference, quantity, value } = props
  const consent = useConsent()
  useEffect(() => {
    if (consent === 'yes') track('order', { quantity, value, once: reference })
  }, [consent, reference, quantity, value])
  return null
}
