import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { adminPolicy } from './lib/csp'
import { sessionCookie } from './lib/server/session'

// Refreshes the administrator session and sets the strict policy. This is not the access check:
// every administrator page, action and route calls requireAdmin().
export async function proxy(request: NextRequest) {
  const policy = adminPolicy(Buffer.from(crypto.randomUUID()).toString('base64'))
  const next = () => {
    const headers = new Headers(request.headers)
    headers.set('Content-Security-Policy', policy)
    return NextResponse.next({ request: { headers } })
  }
  let response = next()
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env
  if (SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY) {
    const db = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      cookieOptions: sessionCookie,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          for (const { name, value } of list) request.cookies.set(name, value)
          response = next()
          for (const { name, value, options } of list) response.cookies.set(name, value, options)
        },
      },
    })
    await db.auth.getClaims()
  }
  response.headers.set('Content-Security-Policy', policy)
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export const config = { matcher: ['/admin', '/admin/:path*'] }
