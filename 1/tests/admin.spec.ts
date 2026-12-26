import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'
import { randomInt, randomUUID } from 'node:crypto'
import { localPhone } from '../lib/orders'
import { createUser, orderArgs, service } from './support/db'

const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ 'x-real-ip': '11.' + [0, 0, 0].map(() => randomInt(255)).join('.') })
  },
})
async function signIn(page: Page, user: { email: string; password: string }) {
  await page.goto('/admin/login')
  await page.getByLabel('البريد الإلكتروني').fill(user.email)
  await page.getByLabel('كلمة المرور').fill(user.password)
  await page.getByRole('button', { name: 'دخول' }).click()
}
const scan = async (page: Page) =>
  expect
    .soft(
      (
        await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      ).violations.map((v) => [v.id, v.nodes.map((n) => n.failureSummary)]),
    )
    .toEqual([])
async function place(changes = {}) {
  const args = orderArgs(changes)
  const { data } = await service.rpc('place_order', args)
  return { ...args, ...data![0] }
}

test('Signed-out visitors get nothing', async ({ page, request }) => {
  const order = await place()
  for (const path of ['/admin', '/admin/orders/' + order.id]) {
    await page.goto(path)
    await expect(page).toHaveURL('/admin/login')
  }
  const reply = await request.get('/admin/export', { maxRedirects: 0 })
  expect(reply.status()).toBe(307)
  expect(await reply.text()).not.toContain(order.reference)
  await scan(page)
})

test('Wrong passwords and ordinary accounts are refused alike', async ({ page }) => {
  const admin = await createUser(true)
  const message = 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
  await signIn(page, { ...admin, password: 'wrong-password' })
  await expect(page.locator('form [role=alert]')).toHaveText(message)
  await signIn(page, await createUser(false))
  await expect(page.locator('form [role=alert]')).toHaveText(message)
  await page.goto('/admin')
  await expect(page).toHaveURL('/admin/login')
})

test('Repeated sign-in attempts are slowed down', async ({ page }) => {
  const admin = await createUser(true)
  for (let i = 0; i < 7; i++) {
    await signIn(page, { ...admin, password: 'wrong-' + i })
    await expect(page.locator('form [role=alert]')).toBeVisible()
  }
  await expect(page.locator('form [role=alert]')).toContainText('محاولات كثيرة')
  await signIn(page, admin)
  await expect(page.locator('form [role=alert]')).toContainText('محاولات كثيرة')
})

for (const width of [390, 1280]) {
  test('Managing orders at ' + width, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 850 })
    const errors: string[] = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    const city = 'مدينة ' + randomUUID().replace(/[^a-f]/g, '')
    const order = await place({ p_city: city, p_name: '<img src=x onerror=alert(1)>' })
    const other = await place({ p_city: city, p_name: '=cmd()', p_quantity: 2 })
    await signIn(page, await createUser(true))
    await expect(page).toHaveURL('/admin')
    const session = (await context.cookies()).filter((c) => c.name.startsWith('sb-'))
    expect(session.length).toBeGreaterThan(0)
    expect(session.every((c) => c.httpOnly && c.secure && c.sameSite === 'Lax')).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await scan(page)
    // Fields stay inside their own column.
    const clipped = await page
      .locator('.filters :is(input, select)')
      .evaluateAll(
        (fields) =>
          fields.filter(
            (el) => el.getBoundingClientRect().width > el.parentElement!.clientWidth + 1,
          ).length,
      )
    expect(clipped).toBe(0)

    const search = page.getByRole('search')
    const list = page.locator('.orders li')
    const find = async (q: string) => {
      await search.getByLabel('بحث').fill(q)
      await search.getByRole('button', { name: 'عرض' }).click()
    }
    for (const q of [order.reference, order.p_phone, localPhone(order.p_phone)]) {
      await find(q)
      await expect(list).toHaveCount(1)
      await expect(list).toContainText(order.reference)
    }
    await find('')
    await search.getByLabel('المدينة').selectOption(city)
    await search.getByRole('button', { name: 'عرض' }).click()
    await expect(list).toHaveCount(2)
    const download = page.waitForEvent('download')
    await page.getByText('تصدير CSV').click()
    const chunks: Buffer[] = []
    for await (const chunk of await (await download).createReadStream())
      chunks.push(chunk as Buffer)
    const csv = Buffer.concat(chunks).toString('utf8')
    expect(csv.startsWith('\ufeff')).toBe(true)
    expect(csv.trim().split('\r\n')).toHaveLength(3)
    expect(csv).toContain('"\'=cmd()"')
    expect(csv).toContain(other.reference)

    await page.goto('/admin?from=2020-01-01&to=2020-01-02')
    await expect(page.getByText('لا توجد طلبات مطابقة.')).toBeVisible()
    await page.goto("/admin?status=bad&from=x&page=-4&q=%25')--")
    await expect(page.getByText('لا توجد طلبات مطابقة.')).toBeVisible()

    await page.goto('/admin/orders/' + order.id)
    await expect(page.getByText('<img src=x onerror=alert(1)>')).toBeVisible()
    await expect(page.getByRole('link', { name: /اتصل/ })).toHaveAttribute(
      'href',
      'tel:' + order.p_phone,
    )
    await expect(page.getByRole('link', { name: /واتساب/ })).toHaveAttribute(
      'href',
      new RegExp('https://wa.me/' + order.p_phone.slice(1)),
    )
    await scan(page)
    for (const [status, label] of [
      ['confirmed', 'تم التأكيد'],
      ['shipped', 'قيد الشحن'],
      ['delivered', 'تم التسليم'],
    ]) {
      await page.getByLabel('حالة الطلب').selectOption(status)
      await page.getByRole('button', { name: 'حفظ الحالة' }).click()
      await expect(page.locator('h1 .badge')).toHaveText(label)
    }
    await page.reload()
    await expect(page.locator('h1 .badge')).toHaveText('تم التسليم')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.getByRole('button', { name: 'خروج' }).click()
    await expect(page).toHaveURL('/admin/login')
    await page.goto('/admin/orders/' + order.id)
    await expect(page).toHaveURL('/admin/login')
    expect(errors).toEqual([])
  })
}
