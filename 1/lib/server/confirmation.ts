import 'server-only'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { serviceClient } from './supabase'

export const confirmationCookie = {
  name: 'forma-order',
  options: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/order',
    maxAge: 60 * 60 * 24,
  },
} as const

/** The order just placed by this browser, without any personal details. */
export async function confirmedOrder() {
  const value = (await cookies()).get(confirmationCookie.name)?.value ?? ''
  const [id, outcome] = value.split('.')
  if (!z.uuid().safeParse(id).success) return null
  const { data, error } = await serviceClient()
    .from('orders')
    .select('reference, product, quantity, delivery_centimes, total_centimes, payment_method')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error('confirmation ' + error.code)
  return data && { ...data, changed: outcome === 'changed' }
}
