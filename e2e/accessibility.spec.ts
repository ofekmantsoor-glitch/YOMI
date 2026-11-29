// Accessibility menu and statement: reachable from every layout, usable by keyboard, no serious axe violations in any mode.
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const PHONE = { width: 390, height: 844 }

async function noSeriousViolations(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  const serious = axe.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
  expect(serious.map(v => `${v.id}: ${v.nodes[0]?.target}`), 'serious accessibility violations').toEqual([])
}

test('menu opens by keyboard, applies every option, persists, and resets', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/join')
  const html = page.locator('html')

  // Skip link is the first Tab stop and moves focus to the main content.
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'דילוג לתוכן הראשי' })
  await expect(skip).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()

  const toggle = page.getByRole('button', { name: 'תפריט נגישות' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'תפריט נגישות' })
  await expect(dialog).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await noSeriousViolations(page)

  await dialog.getByRole('button', { name: 'הגדלת טקסט' }).click()
  await dialog.getByRole('button', { name: 'הגדלת טקסט' }).click()
  await expect(dialog.locator('output')).toHaveText('125%')
  await expect(html).toHaveAttribute('style', /font-size: 125%/)

  for (const [name, cls] of [['ניגודיות גבוהה', 'a11y-contrast'], ['הדגשת קישורים', 'a11y-links'], ['גופן קריא', 'a11y-font'], ['עצירת אנימציות', 'a11y-no-motion']]) {
    const b = dialog.getByRole('button', { name })
    await expect(b).toHaveAttribute('aria-pressed', 'false')
    await b.click()
    await expect(b).toHaveAttribute('aria-pressed', 'true')
    await expect(html).toHaveClass(new RegExp(cls))
  }
  await noSeriousViolations(page) // every mode on at once

  // Esc closes and returns focus to the button.
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(toggle).toBeFocused()

  // Settings survive a reload (kept in this browser only).
  await page.reload()
  await expect(html).toHaveClass(/a11y-contrast/)
  await expect(html).toHaveAttribute('style', /font-size: 125%/)

  await toggle.click()
  await dialog.getByRole('button', { name: 'איפוס הגדרות הנגישות' }).click()
  await expect(html).not.toHaveClass(/a11y-/)
  await expect(dialog.locator('output')).toHaveText('100%')
})

test('statement is linked from both layouts and lists what the law asks for', async ({ page }) => {
  for (const [start, path] of [['/join', '/accessibility'], ['/therapist/login', '/therapist/accessibility']]) {
    await page.goto(start)
    await page.getByRole('contentinfo').getByRole('link', { name: 'הצהרת נגישות' }).click()
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.getByRole('heading', { level: 1, name: 'הצהרת נגישות' })).toBeVisible()
    for (const h of ['רמת הנגישות', 'מה עשינו כדי להנגיש', 'איך משתמשים בתפריט הנגישות', 'מה עוד לא נגיש', 'פניות בנושא נגישות']) {
      await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible()
    }
    await expect(page.getByText('תקן ישראלי 5568 חלק 1')).toBeVisible()
    await expect(page.getByText(/עודכנה לאחרונה/)).toBeVisible()
    // Contact person is an open decision: the page must say so, not invent one.
    await expect(page.getByTestId('contact-undecided')).toContainText('לא הוכרע')
    await noSeriousViolations(page)
  }
})
