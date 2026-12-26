import { createHash, timingSafeEqual } from 'node:crypto'
import { env } from '@/lib/server/env'
import { deliverNotifications } from '@/lib/server/notifications'

export const maxDuration = 30

const digest = (text: string) => createHash('sha256').update(text).digest()

export async function GET(request: Request) {
  const secret = env().CRON_SECRET
  const given = request.headers.get('authorization') ?? ''
  if (!secret || !timingSafeEqual(digest(given), digest('Bearer ' + secret)))
    return new Response('Unauthorized', { status: 401 })
  return Response.json(await deliverNotifications(20), {
    headers: { 'Cache-Control': 'no-store' },
  })
}
