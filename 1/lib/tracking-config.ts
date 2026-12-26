// Shared by server and browser code. The values are public identifiers.
export const trackingIds = {
  ga: process.env.NEXT_PUBLIC_GA_ID?.trim() ?? '',
  meta: process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '',
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID?.trim() ?? '',
}
export const trackingConfigured = Object.values(trackingIds).some(Boolean)
