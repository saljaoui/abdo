import { execFileSync } from 'node:child_process'
import { randomInt, randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../../lib/database.types'

const url = process.env.SUPABASE_URL ?? ''
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url))
  throw new Error('Tests only run against a local Supabase, never a real project.')

const options = { auth: { persistSession: false, autoRefreshToken: false } }
export const service = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, options)
export const visitor = () =>
  createClient<Database>(url, process.env.SUPABASE_PUBLISHABLE_KEY!, options)

/** Runs as the database owner, for set-up that no application role may do. */
export function sql(text: string) {
  return execFileSync(
    'docker',
    [
      'exec',
      '-i',
      'supabase_db_forma-store',
      'psql',
      '-U',
      'postgres',
      '-qtAX',
      '-v',
      'ON_ERROR_STOP=1',
    ],
    { input: text, encoding: 'utf8' },
  ).trim()
}

export const randomPhone = () => '+2126' + String(randomInt(0, 1e8)).padStart(8, '0')

export const orderArgs = (changes: Record<string, unknown> = {}) => ({
  p_key: randomUUID(),
  p_name: 'تجربة المتجر',
  p_phone: randomPhone(),
  p_city: 'الرباط',
  p_address: 'عنوان تجريبي 12',
  p_notes: null as unknown as string,
  p_product: 'منتج تجريبي',
  p_quantity: 1,
  p_unit_price: 10000,
  p_delivery: 2000,
  p_payment: 'cash_on_delivery',
  p_channels: [] as string[],
  ...changes,
})

export async function createUser(admin: boolean) {
  const email = 'test-' + randomUUID() + '@example.com'
  const password = randomUUID()
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (error) throw error
  if (admin) sql(`insert into public.admin_users (user_id) values ('${data.user.id}')`)
  return { email, password, id: data.user.id }
}
