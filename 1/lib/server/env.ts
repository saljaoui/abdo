import 'server-only'
import { z } from 'zod'

const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)

const schema = z
  .object({
    SUPABASE_URL: z.url(),
    SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
    SUPABASE_SECRET_KEY: z.string().min(20),
    CRON_SECRET: optional.refine((v) => !v || v.length >= 24, 'use at least 24 characters'),
    TELEGRAM_BOT_TOKEN: optional,
    TELEGRAM_CHAT_ID: optional,
    TELEGRAM_API_URL: z.url().default('https://api.telegram.org'),
    WHATSAPP_ACCESS_TOKEN: optional,
    WHATSAPP_PHONE_NUMBER_ID: optional,
    WHATSAPP_NOTIFY_TO: optional,
    WHATSAPP_TEMPLATE: optional,
    WHATSAPP_API_URL: z.url().optional(),
    TURNSTILE_SECRET_KEY: optional,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: optional,
  })
  .superRefine((env, ctx) => {
    const together = (keys: (keyof typeof env)[]) => {
      if (keys.some((key) => env[key]) && !keys.every((key) => env[key]))
        ctx.addIssue({ code: 'custom', path: [keys.join(' + ')], message: 'set all or none' })
    }
    together(['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'])
    together([
      'WHATSAPP_ACCESS_TOKEN',
      'WHATSAPP_PHONE_NUMBER_ID',
      'WHATSAPP_NOTIFY_TO',
      'WHATSAPP_TEMPLATE',
      'WHATSAPP_API_URL',
    ])
    together(['TURNSTILE_SECRET_KEY', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY'])
  })

/** Names and reasons only: values are never included. */
export function envProblems() {
  const blankAsMissing = Object.fromEntries(
    Object.entries(process.env).filter(([, value]) => value !== ''),
  )
  const result = schema.safeParse(blankAsMissing)
  return result.success
    ? { env: result.data, problems: [] }
    : { env: null, problems: result.error.issues.map((i) => i.path.join('.') + ': ' + i.message) }
}

let cached: z.output<typeof schema> | undefined
export function env() {
  if (!cached) {
    const { env, problems } = envProblems()
    if (!env) throw new Error('Invalid server configuration. ' + problems.join('; '))
    cached = env
  }
  return cached
}
