import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { money, store, totals, whatsAppLink } from '../lib/store'
import { normalizePhone } from '../lib/checkout'

for (const [width, height] of [
  [320, 650],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
]) {
  test('RTL shopping at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const errors: Error[] = []
    page.on('pageerror', (e) => errors.push(e))
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    expect(await page.locator('body').innerText()).not.toMatch(/[a-zA-Z]/)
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
      await page.locator('.brand').first().click()
    }
    await page.getByText('اكتشف طريقة الاستخدام').click()
    if (width < 761)
      expect(await page.locator('.step-copy').evaluate((el) => el.clientWidth)).toBeGreaterThan(
        width * 0.8,
      )
    await page.getByRole('button', { name: /أضف المكونات/ }).click()
    await expect(page.getByAltText('وضع الخيار في الفتحة العلوية')).toBeVisible()
    await page.getByRole('button', { name: /أدر المقبض/ }).click()
    await expect(page.getByAltText('تدوير المقبض البرتقالي باليد')).toBeVisible()
    const question = page.getByRole('button', { name: 'هل تحتاج القطّاعة إلى الكهرباء؟' })
    await question.click()
    await expect(question).toHaveAttribute('aria-expanded', 'true')
    await question.press('Space')
    await expect(question).toHaveAttribute('aria-expanded', 'false')
    await page.locator('.intro').getByText('اكتشف تفاصيل القطّاعة').click()
    await page.getByRole('button', { name: 'الصورة التالية' }).click()
    await page.getByRole('button', { name: /تكبير صورة القطّاعة أثناء/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: /عرض صورة شفرة التقطيع/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.getByRole('button', { name: /عرض صورة شفرة البشر الناعم/ }).click()
    await page.getByLabel('زيادة الكمية').click()
    await page.locator('#purchase-actions .button').click()
    const cart = page.getByRole('dialog')
    await expect(cart.locator('output')).toHaveText('2')
    await cart.getByLabel('زيادة الكمية').click()
    await expect(cart.locator('output')).toHaveText('3')
    const total = totals(3).total
    await expect(cart.locator('.totals strong')).toContainText(
      total === null ? 'بعد التأكيد' : money(total),
    )
    await expect(cart.locator('.cod')).toHaveCount(store.cashOnDelivery ? 1 : 0)
    await expect(cart.locator('.whatsapp')).toHaveCount(whatsAppLink(3) ? 1 : 0)
    expect(await cart.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.reload()
    await page.getByRole('banner').getByLabel('فتح السلة، الكمية 3').click()
    await cart.getByLabel('إنقاص الكمية').click()
    await expect(cart.locator('output')).toHaveText('2')
    await cart.getByLabel('حذف المنتج').click()
    await expect(cart.getByText('سلّتك فارغة')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(cart).toHaveCount(0)
    expect(errors).toEqual([])
  })
}

test('Moroccan number formats', () => {
  for (const value of ['٠٦ ١٢ ٣٤ ٥٦ ٧٨', '06-12-34-56-78', '+212612345678', '00212612345678'])
    expect(normalizePhone(value)).toBe('+212612345678')
})

test('Arabic validation and guest delivery form', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('.hero-actions .button').click()
  await page.getByText('تأكيد الطلب', { exact: true }).click()
  await expect(page.getByLabel(/الاسم الكامل/)).toBeFocused()
  await expect(page.locator('#phone-error')).toBeVisible()
  await page.locator('input[name=name]').fill('تجربة المتجر')
  await page.locator('input[name=phone]').fill('٠٦ ١٢ ٣٤ ٥٦ ٧٨')
  await page.locator('input[name=city]').fill('الرباط')
  await page.locator('input[name=address]').fill('عنوان تجريبي')
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveCount(0)
  if (process.env.TEST_ORDERS !== '1') return
  await page.getByText('تأكيد الطلب', { exact: true }).click()
  await expect(page.getByText('تم استلام طلبك')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('banner').getByLabel('فتح السلة، الكمية 0')).toBeVisible()
})

test('Accessibility scan', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  async function scan() {
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect
      .soft(report.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]))
      .toEqual([])
  }
  await scan()
  await page.locator('#purchase-actions .button').click()
  await scan()
})

test('Drawer transitions with motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.getByRole('banner').getByLabel('فتح السلة، الكمية 0').click()
  await page.getByLabel('إغلاق السلة').click()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await page.getByRole('banner').getByLabel('فتح السلة، الكمية 0').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})

test('Configured amounts use integer centimes and a single delivery fee', () => {
  const original = { ...store }
  try {
    Object.assign(store, { price: 1234, delivery: 345, whatsApp: '' })
    expect(totals(3)).toEqual({ subtotal: 3702, delivery: 345, total: 4047 })
    expect(whatsAppLink(1)).toBeNull()
    store.delivery = null
    expect(totals(3).total).toBeNull()
    store.whatsApp = 'invalid'
    expect(whatsAppLink(2)).toBeNull()
    store.whatsApp = '12025550123'
    const draft = new URL(whatsAppLink(2)!)
    expect(draft.hostname).toBe('wa.me')
    expect(draft.searchParams.get('text')).toContain('الكمية المطلوبة: 2')
  } finally {
    Object.assign(store, original)
  }
})
