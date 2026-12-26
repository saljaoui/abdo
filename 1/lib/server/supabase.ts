import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '../database.types'
import { env } from './env'
import { sessionCookie } from './session'

/** Bypasses Row Level Security. Only for placing orders and sending notifications. */
export function serviceClient() {
  return createClient<Database>(env().SUPABASE_URL, env().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/** Acts as the signed-in administrator, limited by Row Level Security. */
export async function sessionClient() {
  const jar = await cookies()
  return createServerClient<Database>(env().SUPABASE_URL, env().SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options)
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  })
}

export const currentAdmin = cache(async () => {
  const db = await sessionClient()
  const { data } = await db.auth.getUser()
  if (!data.user) return null
  const { data: entry } = await db
    .from('admin_users')
    .select('user_id')
    .eq('user_id', data.user.id)
    .maybeSingle()
  return entry ? { db, email: data.user.email ?? '' } : null
})

/** Call at the top of every administrator page, action and route. */
export async function requireAdmin() {
  return (await currentAdmin()) ?? redirect('/admin/login')
}
