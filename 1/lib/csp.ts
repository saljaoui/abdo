import { trackingIds } from './tracking-config'

const dev = process.env.NODE_ENV === 'development'

/** Public pages stay static and fast, so they cannot carry a nonce. They never render visitor input. */
export function storefrontPolicy() {
  const script = ["'self'", "'unsafe-inline'"]
  const connect = ["'self'"]
  const img = ["'self'", 'data:', 'blob:']
  const frame: string[] = []
  if (dev) script.push("'unsafe-eval'")
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    script.push('https://challenges.cloudflare.com')
    frame.push('https://challenges.cloudflare.com')
  }
  if (trackingIds.ga) {
    const google = [
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://*.googletagmanager.com',
    ]
    script.push('https://*.googletagmanager.com')
    connect.push(...google)
    img.push(...google)
  }
  if (trackingIds.meta) {
    script.push('https://connect.facebook.net')
    connect.push('https://www.facebook.com', 'https://connect.facebook.net')
    img.push('https://www.facebook.com')
  }
  if (trackingIds.tiktok) {
    script.push('https://analytics.tiktok.com')
    connect.push('https://analytics.tiktok.com')
    img.push('https://analytics.tiktok.com')
  }
  return policy(script, connect, img, frame)
}

/** The dashboard shows text typed by strangers, so only scripts with this request's nonce run. */
export const adminPolicy = (nonce: string) =>
  policy(
    ["'self'", "'nonce-" + nonce + "'", "'strict-dynamic'", ...(dev ? ["'unsafe-eval'"] : [])],
    ["'self'"],
    ["'self'", 'data:'],
    [],
  )

function policy(script: string[], connect: string[], img: string[], frame: string[]) {
  return [
    "default-src 'self'",
    'script-src ' + script.join(' '),
    "style-src 'self' 'unsafe-inline'",
    'img-src ' + img.join(' '),
    "font-src 'self'",
    'connect-src ' + connect.join(' '),
    'frame-src ' + (frame.join(' ') || "'none'"),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}
