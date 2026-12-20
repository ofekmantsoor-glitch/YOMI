// Accessibility (IS 5568 = WCAG 2.0 AA): what the automated scan can't see on its own.
// Covers the skip link, per-screen titles, focus on navigation, the statement page and the display settings menu.
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const PHONE = { width: 390, height: 844 }

/** Stricter than the acceptance suite: every impact level, plus best practices (landmarks, headings). */
async function axeAll(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
  expect(r.violations.map(v => `[${v.impact}] ${v.id}: ${v.nodes[0]?.target}`)).toEqual([])
}
async function enterAsPatient(page: Page) {
  await page.goto('/join')
  await page.locator('details').evaluate(d => { (d as HTMLDetailsElement).open = true })
  await page.getByRole('link', { name: 'כניסה כמטופל/ת ד׳' }).click()
  await expect(page.getByTestId('task-card').first()).toBeVisible()
}

test('skip link is the first tab stop and moves focus to the screen heading', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/join')
  await expect(page.getByRole('heading', { level: 1, name: 'הצטרפות' })).toBeVisible()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'דילוג לתוכן הראשי' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeVisible() // hidden until focused, visible when it is
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'הצטרפות' })).toBeFocused()
})

test('every screen has its own title, and focus moves to the new heading on navigation', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await enterAsPatient(page)
  await expect(page).toHaveTitle('המשימות שלי · יומי')
  await expect(page.getByRole('heading', { level: 1, name: 'המשימות שלי' })).toBeFocused()

  await page.getByRole('link', { name: 'דיווח על לעלות במעלית קומה אחת' }).click()
  await expect(page).toHaveTitle('דיווח: לעלות במעלית קומה אחת · יומי')
  await expect(page.getByRole('heading', { level: 1, name: 'לעלות במעלית קומה אחת' })).toBeFocused()
  await page.getByRole('link', { name: 'יומי', exact: true }).click()

  await page.getByRole('link', { name: 'דיווח על לתעד מחשבה כשעולה חרדה' }).click()
  await expect(page).toHaveTitle('ניטור מחשבות, שלב 1 מתוך 3: לתעד מחשבה כשעולה חרדה · יומי')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('לתעד מחשבה כשעולה חרדה')
  await axeAll(page)

  await page.getByRole('link', { name: 'קווי סיוע' }).click()
  await expect(page).toHaveTitle('קווי סיוע · יומי')
  await expect(page.getByRole('link', { name: /סה״ר.*נפתח בחלון חדש/ })).toBeVisible()
})

test('accessibility statement is linked from patient and therapist screens', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/join')
  await page.getByRole('contentinfo').getByRole('link', { name: 'הצהרת נגישות' }).click()
  await expect(page).toHaveTitle('הצהרת נגישות · יומי')
  for (const h of ['מה הונגש', 'מגבלות ידועות', 'דפדפנים וקוראי מסך', 'רכז הנגישות ופנייה בנושא נגישות'])
    await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible()
  await expect(page.getByText('5568')).toBeVisible()
  await axeAll(page)

  await page.goto('/therapist/login')
  await page.getByRole('contentinfo').getByRole('link', { name: 'הצהרת נגישות' }).click()
  await expect(page).toHaveURL(/\/therapist\/accessibility$/)
  await expect(page.getByRole('heading', { level: 1, name: 'הצהרת נגישות' })).toBeVisible()
})

test('display settings: text size, contrast, links, motion; keyboard friendly and remembered', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/join')
  const open = page.getByRole('button', { name: 'נגישות' })
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'הגדרות תצוגה' })
  await expect(dialog).toBeVisible()
  await axeAll(page)

  const size = dialog.getByRole('slider', { name: 'גודל טקסט' })
  await size.focus()
  await page.keyboard.press('ArrowUp') // one step larger
  await expect(page.locator('html')).toHaveAttribute('data-text', '1')
  await page.keyboard.press('End')
  await expect(dialog.getByText('150%')).toBeVisible()
  await expect(dialog.getByRole('switch', { name: 'ניגודיות גבוהה' })).not.toBeChecked()
  await dialog.getByRole('switch', { name: 'ניגודיות גבוהה' }).check()
  await dialog.getByRole('switch', { name: 'הדגשת קישורים' }).check()
  await dialog.getByRole('switch', { name: 'עצירת אנימציות' }).check()
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-text', '4')
  expect(await html.evaluate(h => getComputedStyle(h).fontSize)).toBe('24px') // 150% of 16px
  await expect(html).toHaveClass(/a11y-contrast/)
  await expect(html).toHaveClass(/a11y-links/)
  await expect(html).toHaveClass(/a11y-motion/)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused() // focus returns to the button
  await axeAll(page) // high contrast must still pass

  await page.reload()
  await expect(html).toHaveAttribute('data-text', '4')
  await expect(html).toHaveClass(/a11y-contrast/)

  await open.click()
  await dialog.getByRole('button', { name: 'איפוס הגדרות' }).click()
  await expect(html).toHaveAttribute('data-text', '0')
  await expect(html).not.toHaveClass(/a11y-contrast/)
})

test('all main screens pass a full automated scan', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/join'); await axeAll(page)
  await page.goto('/help'); await axeAll(page)
  await enterAsPatient(page); await axeAll(page)
  await page.getByRole('link', { name: 'לא ביצעתי: לעלות במעלית קומה אחת' }).click()
  await expect(page.getByText('מה הפריע?')).toBeVisible()
  await axeAll(page)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/therapist/login'); await axeAll(page)
  await page.getByLabel('אימייל').fill('therapist1@yomi.test')
  await page.getByLabel('סיסמה').fill('demo1234')
  await page.getByRole('button', { name: 'כניסה' }).click()
  await page.getByRole('link', { name: /ד׳ \(הדגמה\)/ }).click()
  await expect(page.getByTestId('task-summary').first()).toBeVisible()
  await axeAll(page)
})
