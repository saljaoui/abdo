export const cartKey = 'rotary-slicer:quantity'
const attemptKey = 'forma:checkout'

/** One id per checkout. Sending it again returns the first order instead of creating another. */
export function checkoutId() {
  try {
    const saved = sessionStorage.getItem(attemptKey)
    if (saved) return saved
  } catch {
    /* Storage is blocked. */
  }
  fallback ??= uuid()
  try {
    sessionStorage.setItem(attemptKey, fallback)
  } catch {
    /* Kept in memory. */
  }
  return fallback
}
let fallback: string | null = null

// crypto.randomUUID() is missing on plain http, for example when testing from a phone.
function uuid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

export function finishCheckout() {
  fallback = null
  try {
    sessionStorage.removeItem(attemptKey)
    localStorage.removeItem(cartKey)
  } catch {
    /* Nothing was stored. */
  }
}
