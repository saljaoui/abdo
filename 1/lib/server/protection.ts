import 'server-only'
import { createHmac } from 'node:crypto'
import { headers } from 'next/headers'
import { env } from './env'
import { serviceClient } from './supabase'

export async function clientIp() {
  const list = await headers()
  // Vercel sets these itself and discards values sent by the visitor.
  return (
    list.get('x-real-ip')?.trim() || list.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  )
}

/** Counts in Postgres, so limits hold across serverless instances. Only a keyed hash is stored. */
export async function allowed(action: string, subject: string, limit: number, seconds: number) {
  const key =
    action +
    ':' +
    createHmac('sha256', env().SUPABASE_SECRET_KEY).update(subject).digest('hex').slice(0, 32)
  const { data, error } = await serviceClient().rpc('hit_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: seconds,
  })
  if (error) throw new Error('rate_limit ' + error.code)
  return data
}

/** Optional Cloudflare Turnstile check. Passes when it is not configured. */
export async function human(token: FormDataEntryValue | null, ip: string) {
  const secret = env().TURNSTILE_SECRET_KEY
  if (!secret) return true
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(6000),
    })
    return ((await response.json()) as { success?: boolean }).success === true
  } catch {
    return false
  }
}
