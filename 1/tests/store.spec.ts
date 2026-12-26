import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'
import { randomInt } from 'node:crypto'
import { localPhone } from '../lib/orders'
import { money, store, totals } from '../lib/store'
import { randomPhone, service } from './support/db'

const test = base.extend({
  // Each test is a different visitor for the rate limiter.
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ 'x-real-ip': '10.' + [0, 0, 0].map(() => randomInt(255)).join('.') })
  },
})

test.beforeEach(({ context }) =>
  // Never contact real tracking services from tests.
  context.route(/googletagmanager|facebook|tiktok/, (route) =>
    route.fulfill({ contentType: 'text/javascript', body: '' }),
  ),
)
const decline = (page: Page) =>
  page.addInitScript(() => localStorage.setItem('forma:consent', 'no'))

async function fill(page: Page, phone = randomPhone()) {
  const cart = page.getByRole('dialog')
  await cart.getByLabel('الاسم الكامل').fill('تجربة المتجر')
  await cart.getByLabel('رقم الهاتف').fill(localPhone(phone))
  await cart.getByLabel('المدينة').fill('الرباط')
  await cart.getByLabel('عنوان التوصيل').fill('عنوان تجريبي 12')
  return phone
}
const ordersOf = async (phone: string) =>
  (await service.from('orders').select('*').eq('phone', phone)).data!
const scan = async (page: Page) => {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect
    .soft(report.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]))
    .toEqual([])
}

for (const [width, height] of [
  [320, 650],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
]) {
  test('RTL shopping at ' + width, async ({ page }) => {
    await decline(page)
    await page.setViewportSize({ width, height })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const text = await page.locator('body').innerText()
    expect(text).not.toMatch(/[a-zA-Z]/)
    expect(text).not.toMatch(/[٠-٩]/)
    await expect(page.locator('.hero-price')).toContainText(money(store.price!))

    if (width < 761) {
      await page.getByLabel('فتح القائمة').click()
      await page.getByRole('dialog').getByText('الشفرات', { exact: true }).click()
      await expect(page).toHaveURL(/#features/)
      await expect(page.locator('.mobile-purchase')).toBeVisible()
      await page.locator('.mobile-purchase .button').click()
      await expect(page.getByText('إتمام الطلب')).toBeVisible()
      await page.getByLabel('حذف المنتج').click()
      await expect(page.getByText('سلّتك فارغة')).toBeVisible()
      await page.keyboard.press('Escape')
    }
    await page.getByRole('button', { name: /أضف المكونات/ }).click()
    await expect(page.getByAltText('وضع الخيار في الفتحة العلوية')).toBeVisible()
    const question = page.getByRole('button', { name: 'هل تحتاج القطّاعة إلى الكهرباء؟' })
    await question.click()
    await expect(question).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'الصورة التالية' }).click()
    await page.getByRole('button', { name: /تكبير صورة القطّاعة أثناء/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: /عرض صورة شفرة التقطيع/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.locator('#shop').getByLabel('زيادة الكمية').click()
    await page.locator('#purchase-actions .button').click()
    const cart = page.getByRole('dialog')
    await expect(cart.locator('output')).toHaveText('2')
    await cart.getByLabel('زيادة الكمية').click()
    await expect(cart.locator('.totals strong')).toContainText(money(totals(3).total!))
    expect(await cart.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.reload()
    await page.getByRole('banner').getByLabel('فتح السلة، الكمية 3').click()
    await expect(cart.locator('output')).toHaveText('3')
    expect(errors).toEqual([])
  })
}

test('Validation, order, notification and confirmation', async ({ page, request }) => {
  await decline(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('.hero-actions .button').click()
  await page.getByRole('button', { name: 'تأكيد الطلب' }).click()
  await expect(page.getByLabel('الاسم الكامل')).toBeFocused()
  await expect(page.locator('#phone-error')).toBeVisible()
  await scan(page)
  const phone = await fill(page)
  await page.getByLabel(/ملاحظات/).fill('اتصلوا مساءً')
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'تأكيد الطلب' }).click()
  await expect(page).toHaveURL('/order/confirmed')
  await expect(page.getByRole('heading', { name: /تم استلام طلبك/ })).toBeVisible()
  const [order] = await ordersOf(phone)
  expect(order).toMatchObject({
    notes: 'اتصلوا مساءً',
    unit_price_centimes: store.price,
    total_centimes: totals(1).total,
  })
  await expect(page.locator('.reference')).toHaveText(order.reference)
  // The confirmation shows no personal details.
  const html = await page.content()
  for (const secret of [phone.slice(4), 'عنوان تجريبي', 'تجربة المتجر', order.id])
    expect(html).not.toContain(secret)
  await scan(page)
  await expect
    .poll(async () => (await request.get('http://127.0.0.1:3199/messages')).text())
    .toContain(order.reference)
  await page.goto('/')
  await expect(page.getByRole('banner').getByLabel('فتح السلة، الكمية 0')).toBeVisible()
})

test('Double clicks and a lost reply create one order', async ({ page }) => {
  await decline(page)
  await page.goto('/')
  await page.locator('.hero-actions .button').click()
  const phone = await fill(page)
  // The server saves the order but the visitor never hears back.
  let lost = 0
  await page.route('/', async (route) => {
    if (route.request().method() !== 'POST' || lost++) return route.continue()
    await route.fetch()
    await route.abort()
  })
  const submit = page.getByRole('button', { name: 'تأكيد الطلب' })
  await submit.click()
  await expect(page.locator('.form-error')).toContainText('انقطع الاتصال')
  expect(await ordersOf(phone)).toHaveLength(1)
  await submit.dblclick()
  await expect(page).toHaveURL('/order/confirmed')
  expect(await ordersOf(phone)).toHaveLength(1)
})

test('A changed total or a filled trap is refused', async ({ page }) => {
  await decline(page)
  await page.goto('/')
  await page.locator('.hero-actions .button').click()
  const phone = await fill(page)
  const submit = page.getByRole('button', { name: 'تأكيد الطلب' })
  await page.locator('[name=total]').evaluate((el: HTMLInputElement) => (el.value = '1'))
  await submit.click()
  await expect(page.locator('.form-error')).toContainText('تغيّر الثمن')
  await page
    .locator('[name=total]')
    .evaluate((el: HTMLInputElement, value) => (el.value = value), String(totals(1).total))
  await page.locator('[name=website]').evaluate((el: HTMLInputElement) => (el.value = 'spam'))
  await submit.click()
  await expect(page.locator('.form-error')).toContainText('تعذّر التحقق')
  expect(await ordersOf(phone)).toHaveLength(0)
})

test('Confirmation without an order, policies and missing pages', async ({ page }) => {
  await decline(page)
  await page.goto('/order/confirmed')
  await expect(page.getByText('لا يوجد طلب حديث')).toBeVisible()
  await page.goto('/policies')
  await expect(page.locator('#returns')).toContainText('نص تجريبي')
  await scan(page)
  expect((await page.goto('/missing'))?.status()).toBe(404)
})

test('Home page accessibility', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.consent')).toBeVisible()
  await scan(page)
})

test('Tracking waits for consent, counts an order once and carries no personal data', async ({
  page,
}) => {
  const trackers: string[] = []
  page.on('request', (r) => {
    if (/googletagmanager|facebook|tiktok/.test(r.url())) trackers.push(r.url())
  })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(trackers).toEqual([])
  await page.getByRole('button', { name: 'أوافق', exact: true }).click()
  await expect.poll(() => trackers.length).toBe(3)
  await page.locator('.hero-actions .button').click()
  const phone = await fill(page)
  await page.getByRole('button', { name: 'تأكيد الطلب' }).click()
  await expect(page).toHaveURL('/order/confirmed')
  type W = { fbq: { queue: unknown[][] }; dataLayer: ArrayLike<unknown>[]; ttq: unknown[][] }
  const events = () =>
    page.evaluate(() => {
      const w = window as unknown as W
      return JSON.stringify([
        w.fbq?.queue ?? [],
        (w.dataLayer ?? []).map((entry) => Array.from(entry)),
        w.ttq ?? [],
      ])
    })
  await expect.poll(events).toContain('"Purchase"')
  const all = await events()
  for (const name of ['ViewContent', 'InitiateCheckout', 'PlaceAnOrder', 'view_item', 'purchase'])
    expect(all).toContain('"' + name + '"')
  for (const secret of [phone.slice(4), 'تجربة المتجر', 'الرباط', 'عنوان تجريبي'])
    expect(all).not.toContain(secret)
  await page.reload()
  await page.waitForLoadState('networkidle')
  expect(await events()).not.toContain('"Purchase"')
})

test('Security headers, and hidden from search until ready', async ({ request }) => {
  const home = await request.get('/')
  const headers = home.headers()
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['x-powered-by']).toBeUndefined()
  const html = await home.text()
  expect(html).toContain('noindex')
  expect(html).not.toContain('application/ld+json')
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /')
})

test('Drawer closes with motion enabled', async ({ page }) => {
  await decline(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.getByRole('banner').getByLabel('فتح السلة، الكمية 0').click()
  await page.getByLabel('إغلاق السلة').click()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})
