import { expect, test, type APIRequestContext } from '@playwright/test'
import { orderArgs, service, sql } from './support/db'

// One outage switch is shared, so these run one after another.
test.describe.configure({ mode: 'serial' })
const telegram = 'http://127.0.0.1:3199'
const authorization = 'Bearer ' + process.env.CRON_SECRET
const run = (request: APIRequestContext) =>
  request.get('/api/cron/notifications', { headers: { authorization } })
type Message = { text: string; reply_markup: { inline_keyboard: { url: string }[][] } }
const received = async (request: APIRequestContext, reference: string) =>
  ((await (await request.get(telegram + '/messages')).json()) as Message[]).filter((m) =>
    m.text.includes(reference),
  )
const mode = (request: APIRequestContext, value: string) =>
  request.post(telegram + '/control', { data: { mode: value } })
const place = async (changes = {}) =>
  (await service.rpc('place_order', orderArgs({ p_channels: ['telegram'], ...changes }))).data![0]
const row = async (id: string) =>
  (await service.from('order_notifications').select('*').eq('order_id', id).single()).data!

test.afterEach(({ request }) => mode(request, 'ok'))

test('The delivery endpoint needs its secret', async ({ request }) => {
  const url = '/api/cron/notifications'
  expect((await request.get(url)).status()).toBe(401)
  expect((await request.get(url, { headers: { authorization: 'Bearer x' } })).status()).toBe(401)
})

test('Overlapping workers send each order once, with every detail escaped', async ({ request }) => {
  const order = await place({ p_name: '<b>علي</b> & co', p_notes: 'بعد 5 مساءً' })
  const replies = await Promise.all(Array.from({ length: 6 }, () => run(request)))
  expect(replies.every((r) => r.ok())).toBe(true)
  await expect.poll(async () => (await row(order.id)).status).toBe('sent')
  const messages = await received(request, order.reference)
  expect(messages).toHaveLength(1)
  for (const part of [
    '🛒',
    '&lt;b&gt;علي&lt;/b&gt; &amp; co',
    'الرباط',
    'عنوان تجريبي 12',
    'منتج تجريبي',
    '120',
    'بعد 5 مساءً',
    'تاريخ الطلب',
  ])
    expect(messages[0].text).toContain(part)
  expect(messages[0].reply_markup.inline_keyboard[0][0].url).toContain('https://wa.me/2126')
  await run(request)
  expect(await received(request, order.reference)).toHaveLength(1)
})

test('An outage keeps the order, waits, then delivers', async ({ request }) => {
  await mode(request, 'fail')
  const order = await place()
  await run(request)
  await expect.poll(async () => (await row(order.id)).last_error).toContain('500')
  expect(await row(order.id)).toMatchObject({ status: 'pending', attempts: 1 })
  expect((await service.from('orders').select('id').eq('id', order.id)).data).toHaveLength(1)

  await mode(request, 'ok')
  await run(request)
  // Not due yet: retries are spaced out.
  expect((await row(order.id)).attempts).toBe(1)
  sql(
    `update public.order_notifications set next_attempt_at = now() where order_id = '${order.id}'`,
  )
  await run(request)
  await expect.poll(async () => (await row(order.id)).status).toBe('sent')
  expect(await received(request, order.reference)).toHaveLength(1)
})

test('An interrupted worker is replaced, and gives up after twelve attempts', async ({
  request,
}) => {
  const order = await place()
  const lost = `update public.order_notifications set status = 'sending', next_attempt_at = now()`
  sql(`${lost}, attempts = 1 where order_id = '${order.id}'`)
  await run(request)
  await expect.poll(async () => (await row(order.id)).status).toBe('sent')
  sql(`${lost}, attempts = 12 where order_id = '${order.id}'`)
  await run(request)
  expect((await row(order.id)).status).toBe('failed')
  sql(`delete from public.order_notifications where order_id = '${order.id}'`)
})
