import type { Page } from '@playwright/test'
import { REGS, expect, signIn, test } from './mockBackend'

// The UX playbook's patterns where they are wired into real screens
// (docs/ux-ui-playbook.md; the numbers are its pattern numbers).

async function openFirmList(page: Page) {
  await signIn(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'General Partners' }).click()
  await expect(page.getByText(REGS.formPf.title)).toBeVisible()
}

test.describe('25 forgiving search', () => {
  test('a typo still finds the development', async ({ page }) => {
    await openFirmList(page)
    await page.getByLabel('Search developments').fill('charjes')
    await expect(page.getByText(REGS.adviserCase.title)).toBeVisible()
    await expect(page.getByText(REGS.formPf.title)).toHaveCount(0)
  })

  test('nothing found offers the spelling that would find something', async ({ page }) => {
    await openFirmList(page)
    await page.getByLabel('Search developments').fill('dsiclsorues')
    await page.getByRole('button', { name: 'disclosures' }).click()
    await expect(page.getByLabel('Search developments')).toHaveValue('disclosures')
    await expect(page.getByText(REGS.adviserCase.title)).toBeVisible()
  })
})

test.describe('30 recently viewed', () => {
  test('a development opened earlier is one tap away on the dashboard, and the history can be cleared', async ({ page }) => {
    await openFirmList(page)
    await page.getByText(REGS.adviserCase.title).click()
    await expect(page.getByRole('heading', { level: 1, name: REGS.adviserCase.title })).toBeVisible()
    await page.goto('/')
    const recent = page.getByRole('region', { name: 'Recently viewed' })
    await expect(recent.getByRole('link', { name: new RegExp(REGS.adviserCase.title) })).toBeVisible()

    await recent.getByRole('link', { name: new RegExp(REGS.adviserCase.title) }).click()
    await expect(page).toHaveURL(/\/developments\/reg-case$/)

    await page.goto('/')
    await page.getByRole('button', { name: 'Clear history' }).click()
    await expect(page.getByRole('region', { name: 'Recently viewed' })).toHaveCount(0)
  })
})

test.describe('14 hold to confirm', () => {
  async function openFund(page: Page) {
    await signIn(page)
    await page.goto('/profile/funds')
    await page.getByRole('button', { name: /Harbor Fund I\b/ }).first().click()
    return page.getByRole('button', { name: 'Hold to remove Harbor Fund I' })
  }

  test('a click alone removes nothing and says how it works', async ({ page, backend }) => {
    const remove = await openFund(page)
    await remove.click()
    await expect(remove).toHaveText('Hold for a second')
    await page.waitForTimeout(1300)
    expect(backend.called('DELETE', 'rest/v1/funds')).toHaveLength(0)
  })

  test('holding Space for a second removes the fund', async ({ page, backend }) => {
    const remove = await openFund(page)
    await remove.focus()
    await page.keyboard.down('Space')
    await page.waitForTimeout(1200)
    await page.keyboard.up('Space')
    await expect.poll(() => backend.called('DELETE', 'rest/v1/funds').length).toBe(1)
  })
})

test.describe('27 inline validation', () => {
  test('the sign-in email is checked on leaving it, and the message goes once it is fixed', async ({ page }) => {
    await page.goto('/sign-in')
    const email = page.getByLabel('Email')
    await email.fill('dana@harbor')
    await email.blur()
    await expect(page.getByText('Check the part after the @: “harbor” should look like firm.com.')).toBeVisible()
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await email.fill('dana@harbor.test')
    await expect(page.getByText(/should look like firm.com/)).toHaveCount(0)
  })

  test('submitting with an empty email focuses it and says why', async ({ page }) => {
    await page.goto('/sign-in')
    await page.getByLabel('Password', { exact: true }).focus()
    await page.getByRole('region', { name: 'Sign in' }).getByRole('button', { name: 'Sign In' }).click()
    await expect(page.getByText('Enter your email address.')).toBeVisible()
    await expect(page.getByLabel('Email')).toBeFocused()
  })
})
