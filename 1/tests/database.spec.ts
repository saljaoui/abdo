import { expect, test } from '@playwright/test'
import { createUser, orderArgs, randomPhone, service, sql, visitor } from './support/db'

const place = async (args: ReturnType<typeof orderArgs>) => {
  const { data, error } = await service.rpc('place_order', args)
  expect(error).toBeNull()
  return data![0]
}
const countFor = (phone: string) =>
  Number(sql(`select count(*) from public.orders where phone = '${phone}'`))

test('Saves an order and computes the total in the database', async () => {
  const args = orderArgs({ p_quantity: 3 })
  const { id, outcome, reference } = await place(args)
  expect(outcome).toBe('created')
  expect(reference).toMatch(/^[0-9A-F]{8}$/)
  const { data } = await service.from('orders').select('*').eq('id', id).single()
  expect(data).toMatchObject({ total_centimes: 32000, status: 'new', phone: args.p_phone })
})

test('Simultaneous and repeated submissions create one order', async () => {
  const args = orderArgs({ p_channels: ['whatsapp'] })
  // Keep this row away from the delivery worker used by other tests.
  const results = await Promise.all(Array.from({ length: 12 }, () => place(args)))
  expect(new Set(results.map((r) => r.id)).size).toBe(1)
  expect(results.filter((r) => r.outcome === 'created')).toHaveLength(1)
  expect(countFor(args.p_phone)).toBe(1)
  expect(
    sql(`select count(*) from public.order_notifications where order_id='${results[0].id}'`),
  ).toBe('1')
  sql(`delete from public.order_notifications where order_id='${results[0].id}'`)

  // Same details from another tab.
  expect((await place(orderArgs({ p_phone: args.p_phone }))).outcome).toBe('duplicate')
  // Same checkout with an edited address.
  const edited = await place({ ...args, p_address: 'عنوان آخر 99' })
  expect(edited).toMatchObject({ id: results[0].id, outcome: 'changed' })
  expect(countFor(args.p_phone)).toBe(1)
})

test('One phone number is limited to five orders a day', async () => {
  const p_phone = randomPhone()
  const outcomes: string[] = []
  for (let i = 1; i <= 6; i++)
    outcomes.push((await place(orderArgs({ p_phone, p_quantity: i }))).outcome)
  expect(outcomes).toEqual([...Array(5).fill('created'), 'limited'])
})

test('The database rejects invalid rows even from the server', async () => {
  for (const bad of [
    { p_quantity: 0 },
    { p_quantity: 100 },
    { p_unit_price: 0 },
    { p_delivery: -1 },
    { p_phone: '0612345678' },
    { p_payment: 'card' },
  ]) {
    const { error } = await service.rpc('place_order', orderArgs(bad))
    expect(error?.code, JSON.stringify(bad)).toBe('23514')
  }
})

test('Visitors and ordinary accounts cannot reach any customer data', async () => {
  const { id } = await place(orderArgs())
  const user = await createUser(false)
  const member = visitor()
  expect((await member.auth.signInWithPassword(user)).error).toBeNull()
  for (const client of [visitor(), member]) {
    for (const table of ['orders', 'order_notifications', 'admin_users'] as const) {
      const { data } = await client.from(table).select('*')
      expect(data ?? []).toEqual([])
    }
    const { data } = await client
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select()
    expect(data ?? []).toEqual([])
    expect((await client.rpc('place_order', orderArgs())).error).toBeTruthy()
    expect((await client.rpc('claim_notifications', { p_limit: 1 })).error).toBeTruthy()
    expect((await client.rpc('retry_notifications', { p_order: id })).error).toBeTruthy()
    expect((await client.rpc('search_orders', {})).data ?? []).toEqual([])
    expect((await client.from('admin_users').insert({ user_id: user.id })).error).toBeTruthy()
  }
  expect((await service.from('orders').select('status').eq('id', id).single()).data?.status).toBe(
    'new',
  )
})

test('Accounts cannot be created publicly', async () => {
  const { error } = await visitor().auth.signUp({
    email: 'stranger@example.com',
    password: 'long-enough-password',
  })
  expect(error).toBeTruthy()
})

test('Administrators change the status and nothing else', async () => {
  const { id } = await place(orderArgs())
  const admin = visitor()
  await admin.auth.signInWithPassword(await createUser(true))
  expect((await admin.from('orders').select('id').eq('id', id)).data).toHaveLength(1)
  expect(
    (await admin.from('orders').update({ status: 'confirmed' }).eq('id', id).select('status')).data,
  ).toEqual([{ status: 'confirmed' }])
  expect((await admin.from('orders').update({ quantity: 9 }).eq('id', id)).error?.code).toBe(
    '42501',
  )
  expect((await admin.from('orders').delete().eq('id', id)).error?.code).toBe('42501')
})

test('Rate limit counts across concurrent requests', async () => {
  const p_key = 'test:' + randomPhone()
  const results = await Promise.all(
    Array.from({ length: 10 }, () =>
      service.rpc('hit_rate_limit', { p_key, p_limit: 4, p_window_seconds: 86400 }),
    ),
  )
  expect(results.filter((r) => r.data === true)).toHaveLength(4)
})

test('Every table has row level security', () => {
  expect(
    sql(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname in ('public', 'private') and c.relkind = 'r' and not c.relrowsecurity`),
  ).toBe('')
})

test('Dashboard figures: revenue counts delivered orders only', () => {
  // Runs inside a transaction that is rolled back, so other tests cannot disturb the totals.
  const result = sql(`
    begin;
    delete from public.orders;
    insert into public.orders (reference, idempotency_key, customer_name, phone, city, address,
      product, quantity, unit_price_centimes, delivery_centimes, payment_method, status)
    select s::text, gen_random_uuid(), 'اسم', '+212600000000', 'فاس', 'عنوان', 'منتج', 2, 10000, 2000,
      'cash_on_delivery', s
    from unnest(enum_range(null::public.order_status)) s;
    select * from public.order_stats();
    rollback;`)
  expect(result).toBe('5|1|1|1|1|1|22000')
})
