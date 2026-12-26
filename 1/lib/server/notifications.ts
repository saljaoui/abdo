import 'server-only'
import { money, store } from '../store'
import { siteUrl } from '../site'
import { customerWhatsApp, formatDate, localPhone } from '../orders'
import type { Database } from '../database.types'
import { env } from './env'
import { serviceClient } from './supabase'

type Order = Database['public']['Tables']['orders']['Row']
type Result = { error: string | null; retryAfter?: number }

export function enabledChannels() {
  const channels: string[] = []
  if (env().TELEGRAM_BOT_TOKEN) channels.push('telegram')
  if (env().WHATSAPP_ACCESS_TOKEN) channels.push('whatsapp')
  return channels
}

const details = (order: Order) => [
  ['رقم الطلب', order.reference],
  ['الاسم الكامل', order.customer_name],
  ['رقم الهاتف', localPhone(order.phone)],
  ['المدينة', order.city],
  ['عنوان التوصيل', order.address],
  ['المنتج', order.product],
  ['الكمية', String(order.quantity)],
  ['المبلغ الإجمالي', money(order.total_centimes)],
  ['تاريخ الطلب', formatDate(order.created_at)],
]

async function post(url: string, body: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  })
  const json = await response.json().catch(() => ({}))
  return { ok: response.ok, status: response.status, json }
}

async function telegram(order: Order): Promise<Result> {
  const escape = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const lines = details(order)
  if (order.notes) lines.push(['ملاحظات', order.notes])
  const buttons = [
    { text: 'مراسلة العميل عبر واتساب', url: customerWhatsApp(order, store.brand) },
    // Telegram rejects buttons that point to localhost.
    ...(siteUrl ? [{ text: 'فتح الطلب', url: siteUrl + '/admin/orders/' + order.id }] : []),
  ]
  const { ok, status, json } = await post(
    env().TELEGRAM_API_URL + '/bot' + env().TELEGRAM_BOT_TOKEN + '/sendMessage',
    {
      chat_id: env().TELEGRAM_CHAT_ID,
      parse_mode: 'HTML',
      text:
        '🛒 <b>طلب جديد</b>\n\n' +
        lines.map(([label, value]) => '<b>' + label + ':</b> ' + escape(value)).join('\n'),
      link_preview_options: { is_disabled: true },
      reply_markup: { inline_keyboard: buttons.map((button) => [button]) },
    },
  )
  if (ok && json.ok) return { error: null }
  return {
    error: 'HTTP ' + status + ' ' + (json.description ?? ''),
    retryAfter: json.parameters?.retry_after,
  }
}

// Official Cloud API. The approved template needs nine body variables, in the order of details().
async function whatsapp(order: Order): Promise<Result> {
  const { ok, status, json } = await post(
    env().WHATSAPP_API_URL + '/' + env().WHATSAPP_PHONE_NUMBER_ID + '/messages',
    {
      messaging_product: 'whatsapp',
      to: env().WHATSAPP_NOTIFY_TO,
      type: 'template',
      template: {
        name: env().WHATSAPP_TEMPLATE,
        language: { code: 'ar' },
        components: [
          {
            type: 'body',
            parameters: details(order).map(([, text]) => ({ type: 'text', text })),
          },
        ],
      },
    },
    { Authorization: 'Bearer ' + env().WHATSAPP_ACCESS_TOKEN },
  )
  return ok ? { error: null } : { error: 'HTTP ' + status + ' code ' + (json.error?.code ?? '?') }
}

/**
 * Sends whatever is due. Rows are claimed under a lock, so parallel runs never send the same one.
 * A timeout after the provider accepted a message can repeat it: a repeat is safer than a lost order.
 */
export async function deliverNotifications(limit = 10) {
  const db = serviceClient()
  const { data: jobs, error } = await db.rpc('claim_notifications', { p_limit: limit })
  if (error) {
    console.error('notifications: claim failed', error.code)
    return { sent: 0, failed: 0 }
  }
  if (!jobs.length) return { sent: 0, failed: 0 }
  const { data: orders } = await db
    .from('orders')
    .select('*')
    .in(
      'id',
      jobs.map((job) => job.order_id),
    )
  const results = await Promise.all(
    jobs.map(async (job) => {
      const order = orders?.find((item) => item.id === job.order_id)
      let result: Result
      try {
        if (!order) result = { error: 'order could not be read' }
        else if (!enabledChannels().includes(job.channel)) result = { error: 'not configured' }
        else result = await (job.channel === 'telegram' ? telegram(order) : whatsapp(order))
      } catch (e) {
        result = { error: e instanceof Error ? e.name : 'network error' }
      }
      const { error } = await db.rpc('finish_notification', {
        p_id: job.id,
        p_attempt: job.attempts,
        p_error: result.error as string,
        p_retry_after: result.retryAfter,
      })
      if (error) console.error('notifications: result not saved', job.id, error.code)
      if (result.error) console.error('notifications:', job.channel, job.id, result.error)
      return !result.error
    }),
  )
  const sent = results.filter(Boolean).length
  return { sent, failed: results.length - sent }
}
