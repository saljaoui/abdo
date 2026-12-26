import 'server-only'
import { normalizePhone } from '../checkout'
import { isStatus } from '../orders'

export type SearchParams = Record<string, string | string[] | undefined>

/** Turns address-bar parameters into search_orders() arguments. Anything invalid is ignored. */
export function readFilters(params: SearchParams) {
  const text = (key: string, max: number) => {
    const value = params[key]
    return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined
  }
  const date = (key: string) => {
    const value = text(key, 10)
    return value && /^20\d\d-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value))
      ? value
      : undefined
  }
  const q = text('q', 100)
  const status = text('status', 20)
  // "06 12", "+212612" and "612" all find +212612...
  const digits = q && /^[\d٠-٩۰-۹+\s().-]{3,}$/.test(q) ? normalizePhone(q) : undefined
  return {
    values: {
      q,
      city: text('city', 80),
      status: isStatus(status) ? status : undefined,
      from: date('from'),
      to: date('to'),
    },
    args: {
      p_search: q?.replace(/^#/, ''),
      p_phone: digits,
      p_city: text('city', 80),
      p_status: isStatus(status) ? status : undefined,
      p_from: date('from'),
      p_to: date('to'),
    },
    page: Math.min(Math.max(Number.parseInt(text('page', 6) ?? '1', 10) || 1, 1), 10000),
  }
}
