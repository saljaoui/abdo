'use client'
// Optional GA4, Meta and TikTok tracking. Nothing loads before the visitor agrees,
// and no name, phone number, city or address is ever passed to these services.
import { store } from './store'
import { trackingConfigured, trackingIds as ids } from './tracking-config'

const consentKey = 'forma:consent'
const changed = 'forma:consent-changed'
export type Consent = 'yes' | 'no' | null

export function readConsent(): Consent {
  try {
    const value = localStorage.getItem(consentKey)
    return value === 'yes' || value === 'no' ? value : null
  } catch {
    return 'no'
  }
}
export function saveConsent(value: Consent) {
  try {
    if (value) localStorage.setItem(consentKey, value)
    else localStorage.removeItem(consentKey)
  } catch {
    /* Storage is blocked: stay without tracking. */
  }
  window.dispatchEvent(new Event(changed))
}
export function onConsentChange(listener: () => void) {
  window.addEventListener(changed, listener)
  return () => window.removeEventListener(changed, listener)
}

type Queue = unknown[] & Record<string, unknown>
type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void
  queue: unknown[]
  push: unknown
  loaded: boolean
  version: string
}
type TrackingWindow = Window & {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
  fbq?: Fbq
  _fbq?: Fbq
  TiktokAnalyticsObject?: string
  ttq?: Queue & { track?: (name: string, data: object, options?: object) => void }
}

function load(src: string) {
  const script = document.createElement('script')
  script.async = true
  script.src = src
  document.head.append(script)
}

let started = false
function start() {
  if (started) return true
  if (!trackingConfigured || readConsent() !== 'yes') return false
  started = true
  const w = window as TrackingWindow
  if (ids.ga) {
    const layer = (w.dataLayer ??= [])
    // gtag.js only understands the arguments object itself.
    w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      layer.push(arguments)
    }
    w.gtag('js', new Date())
    w.gtag('config', ids.ga, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    })
    load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ids.ga))
  }
  if (ids.meta) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args)
      else fbq.queue.push(args)
    } as Fbq
    Object.assign(fbq, { queue: [], push: fbq, loaded: true, version: '2.0' })
    w.fbq = w._fbq = fbq
    // Stops the pixel from reading buttons and form fields by itself.
    fbq('set', 'autoConfig', false, ids.meta)
    fbq('init', ids.meta)
    fbq('track', 'PageView')
    load('https://connect.facebook.net/en_US/fbevents.js')
  }
  if (ids.tiktok) {
    w.TiktokAnalyticsObject = 'ttq'
    const ttq = (w.ttq = [] as unknown as NonNullable<TrackingWindow['ttq']>)
    for (const name of ['page', 'track', 'identify', 'instances', 'ready', 'load'])
      ttq[name] = (...args: unknown[]) => ttq.push([name, ...args])
    const url = 'https://analytics.tiktok.com/i18n/pixel/events.js'
    ttq._i = { [ids.tiktok]: Object.assign([], { _u: url }) }
    ttq._t = { [ids.tiktok]: Date.now() }
    ttq._o = { [ids.tiktok]: {} }
    ttq.push(['page'])
    load(url + '?sdkid=' + encodeURIComponent(ids.tiktok) + '&lib=ttq')
  }
  return true
}

const names = {
  view: ['view_item', 'ViewContent', 'ViewContent'],
  checkout: ['begin_checkout', 'InitiateCheckout', 'InitiateCheckout'],
  // An order was placed. With cash on delivery no money has been collected yet.
  order: ['purchase', 'Purchase', 'PlaceAnOrder'],
} as const

/** `once` names the event: a repeat with the same name in this browser is ignored. */
export function track(
  event: keyof typeof names,
  { quantity, value, once }: { quantity: number; value: number | null; once: string },
) {
  if (!start()) return
  const seen = 'forma:event:' + once
  try {
    const storage = event === 'order' ? localStorage : sessionStorage
    if (storage.getItem(seen)) return
    storage.setItem(seen, '1')
  } catch {
    return
  }
  const [ga, meta, tiktok] = names[event]
  const w = window as TrackingWindow
  const amount = value === null ? {} : { value: value / 100, currency: store.currency }
  const id = 'forma-slicer'
  w.gtag?.('event', ga, {
    ...amount,
    ...(event === 'order' && { transaction_id: once }),
    items: [{ item_id: id, item_name: store.product, quantity }],
  })
  w.fbq?.(
    'track',
    meta,
    { ...amount, content_ids: [id], content_type: 'product', num_items: quantity },
    { eventID: once },
  )
  w.ttq?.track?.(
    tiktok,
    { ...amount, contents: [{ content_id: id, content_type: 'product', quantity }] },
    { event_id: once },
  )
}
