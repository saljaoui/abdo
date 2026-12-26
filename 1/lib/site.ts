import { canOrder, store, whatsAppLink } from './store'

function publicUrl() {
  try {
    const url = new URL(process.env.SITE_URL ?? '')
    return url.protocol === 'https:' ? url.origin : null
  } catch {
    return null
  }
}

/** The public https address, or null until it is configured. */
export const siteUrl = publicUrl()

/** What still blocks search indexing. Empty when the store is ready. */
export function launchBlockers() {
  const missing: string[] = []
  if (!siteUrl) missing.push('SITE_URL')
  if (store.price === null) missing.push('NEXT_PUBLIC_PRICE_MAD')
  if (store.delivery === null) missing.push('NEXT_PUBLIC_DELIVERY_MAD')
  if (!whatsAppLink() && !store.email)
    missing.push('NEXT_PUBLIC_WHATSAPP or NEXT_PUBLIC_CONTACT_EMAIL')
  if (!store.returns) missing.push('NEXT_PUBLIC_RETURNS_AR')
  if (!store.seller) missing.push('NEXT_PUBLIC_SELLER_AR')
  if (store.demo) missing.push('NEXT_PUBLIC_DEMO must be off')
  return missing
}

const preview = !!process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production'
export const indexable = canOrder() && !preview && launchBlockers().length === 0
