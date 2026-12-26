// Writes settings for the local Supabase stack. Values are placeholders, not business data.
//   npm run env:dev   -> .env.local (never overwrites an existing file)
//   npm run env:test  -> .env.test.local
import { execFileSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'

const test = process.argv[2] === 'test'
const file = test ? '.env.test.local' : '.env.local'
if (!test && existsSync(file)) {
  console.log(file + ' already exists: nothing changed.')
  process.exit(0)
}
const status = JSON.parse(
  execFileSync('npx', ['-y', 'supabase@3.8.0', 'status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }),
)
const publishable = status.PUBLISHABLE_KEY ?? status.ANON_KEY
const secret = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY
if (!status.API_URL || !publishable || !secret)
  throw new Error('Start Supabase first: npm run db:start')

const values = {
  NEXT_PUBLIC_DEMO: 'true',
  NEXT_PUBLIC_PRICE_MAD: '100',
  NEXT_PUBLIC_DELIVERY_MAD: '20',
  NEXT_PUBLIC_CASH_ON_DELIVERY: 'true',
  NEXT_PUBLIC_RETURNS_AR: 'نص تجريبي: أدخل سياسة الإرجاع المعتمدة قبل الإطلاق.',
  NEXT_PUBLIC_SELLER_AR: 'نص تجريبي: أدخل معلومات البائع القانونية قبل الإطلاق.',
  SUPABASE_URL: status.API_URL,
  SUPABASE_PUBLISHABLE_KEY: publishable,
  SUPABASE_SECRET_KEY: secret,
  CRON_SECRET: 'local-development-cron-secret',
  ...(test && {
    NEXT_PUBLIC_GA_ID: 'G-TEST',
    NEXT_PUBLIC_META_PIXEL_ID: '1000',
    NEXT_PUBLIC_TIKTOK_PIXEL_ID: 'TEST',
    TELEGRAM_BOT_TOKEN: 'test-token',
    TELEGRAM_CHAT_ID: '1',
    TELEGRAM_API_URL: 'http://127.0.0.1:3199',
  }),
}
writeFileSync(
  file,
  Object.entries(values)
    .map(([name, value]) => name + "='" + value + "'")
    .join('\n') + '\n',
  { mode: 0o600 },
)
console.log('Wrote ' + file)
