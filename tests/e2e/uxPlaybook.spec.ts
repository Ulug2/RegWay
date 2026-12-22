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
    // One click, so it can be taken back.
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('region', { name: 'Recently viewed' })).toBeVisible()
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

  test('holding Space for a second removes the fund, and focus moves to the next', async ({ page, backend }) => {
    const remove = await openFund(page)
    await remove.focus()
    await page.keyboard.down('Space')
    await page.waitForTimeout(1200)
    await page.keyboard.up('Space')
    await expect.poll(() => backend.called('DELETE', 'rest/v1/funds').length).toBe(1)
    await expect(page.getByRole('button', { name: /Harbor Fund II\b/ })).toBeFocused()
  })

  test('a screen reader\'s bare click arms it, and a second one removes', async ({ page, backend }) => {
    const remove = await openFund(page)
    // Browse-mode activation: a click event with no press before it.
    await remove.dispatchEvent('click')
    await expect(remove).toHaveText('Press again to confirm')
    await expect(remove).toHaveAccessibleName('Hold to remove Harbor Fund I: press again to confirm')
    expect(backend.called('DELETE', 'rest/v1/funds')).toHaveLength(0)
    await remove.dispatchEvent('click')
    await expect.poll(() => backend.called('DELETE', 'rest/v1/funds').length).toBe(1)
  })

  test('a remove the server refuses says so, and the fund stays', async ({ page }) => {
    await page.route('**/rest/v1/funds**', route =>
      route.request().method() === 'DELETE' ? route.fulfill({ status: 500, json: { message: 'refused' } }) : route.fallback(),
    )
    const remove = await openFund(page)
    await remove.focus()
    await page.keyboard.down('Space')
    await page.waitForTimeout(1200)
    await page.keyboard.up('Space')
    await expect(page.getByRole('alert').getByText('Could not remove Harbor Fund I. Try again.')).toBeVisible()
    await expect(remove).toBeVisible()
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

test.describe('14 undo, for one-click removals', () => {
  test('a dismissed development comes back with Undo, and is restored on the server', async ({ page, backend }) => {
    await openFirmList(page)
    const card = page.locator('.group', { hasText: REGS.adviserCase.title })
    await card.hover()
    await card.getByRole('button', { name: 'Dismiss' }).click()
    await expect(page.getByText(REGS.adviserCase.title)).toHaveCount(0)
    await expect(page.getByRole('status').getByText(/^Dismissed\./)).toBeVisible()

    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByText(REGS.adviserCase.title)).toBeVisible()
    await expect.poll(() => backend.called('PATCH', 'rest/v1/regulation_relevance').length).toBe(2)
    const [, restore] = backend.called('PATCH', 'rest/v1/regulation_relevance')
    expect(restore.body.dismissed_at).toBeNull()
  })

  test('a dismiss the server refuses says so, and only that card comes back', async ({ page }) => {
    await page.route('**/rest/v1/regulation_relevance**', route =>
      route.request().method() === 'PATCH' ? route.fulfill({ status: 500, json: { message: 'refused' } }) : route.fallback(),
    )
    await openFirmList(page)
    const card = page.locator('.group', { hasText: REGS.adviserCase.title })
    await card.hover()
    await card.getByRole('button', { name: 'Dismiss' }).click()
    await expect(page.getByRole('status').getByText('Could not dismiss it. It is back in the list.')).toBeVisible()
    await expect(page.getByText(REGS.adviserCase.title)).toBeVisible()
  })

  test('dismissing with the keyboard leaves the focus on a neighbouring card', async ({ page }) => {
    await openFirmList(page)
    const card = page.locator('.group', { hasText: REGS.adviserCase.title })
    await card.getByRole('button', { name: 'Dismiss' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText(REGS.adviserCase.title)).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('article'))).toBe(true)
  })

  test('dismissing from the development page goes back, and Undo reopens it', async ({ page }) => {
    await openFirmList(page)
    await page.getByText(REGS.adviserCase.title).click()
    await expect(page.getByRole('heading', { level: 1, name: REGS.adviserCase.title })).toBeVisible()
    await page.getByRole('button', { name: 'Dismiss', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: REGS.adviserCase.title })).toHaveCount(0)
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('heading', { level: 1, name: REGS.adviserCase.title })).toBeVisible()
  })
})

test.describe('27 onboarding says what is missing', () => {
  test('Continue with answers missing focuses the first one and says how many are left', async ({ page, backend }) => {
    backend.tables.firm_members = []
    await signIn(page)
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Tell us about your firm' })).toBeVisible()
    await page.getByRole('button', { name: 'Continue →' }).click()
    await expect(page.getByLabel('Your name')).toBeFocused()
    await expect(page.getByRole('alert')).toHaveText(/^\d+ answers? still needed above$/)
    await expect(page.getByRole('heading', { name: 'Tell us about your firm' })).toBeVisible()
  })
})

test.describe('4 notes save at once', () => {
  test('a note is listed as soon as it is saved, and the field clears', async ({ page, backend }) => {
    await openFirmList(page)
    await page.getByText(REGS.adviserCase.title).click()
    await page.getByRole('button', { name: 'Add Note' }).click()
    await page.getByLabel('New note').fill('Check with outside counsel.')
    await page.getByRole('button', { name: 'Save Note' }).click()
    await expect(page.getByText('Check with outside counsel.')).toBeVisible()
    await expect(page.getByLabel('New note')).toHaveValue('')
    await expect.poll(() => backend.called('POST', 'rest/v1/regulation_notes').length).toBe(1)
  })

  test('a note that saved stays saved when reloading the list fails', async ({ page, backend }) => {
    await openFirmList(page)
    await page.getByText(REGS.adviserCase.title).click()
    await page.getByRole('button', { name: 'Add Note' }).click()
    // The save goes through; the reload of the notes after it does not.
    await page.route('**/rest/v1/regulation_notes**', route =>
      route.request().method() === 'GET' ? route.fulfill({ status: 500, json: { message: 'down' } }) : route.fallback(),
    )
    await page.getByLabel('New note').fill('Check with outside counsel.')
    await page.getByRole('button', { name: 'Save Note' }).click()
    await expect.poll(() => backend.called('POST', 'rest/v1/regulation_notes').length).toBe(1)
    await expect(page.getByText('Check with outside counsel.')).toBeVisible()
    await expect(page.getByLabel('New note')).toHaveValue('')
    await expect(page.getByText('The note was not saved. Try again.')).toHaveCount(0)
  })
})

test.describe('27 adding a fund says what is missing', () => {
  test('Add Fund with answers missing flags them and focuses the first', async ({ page }) => {
    await signIn(page)
    await page.goto('/profile/funds')
    const card = page.locator('.glass-card', { has: page.getByRole('heading', { name: 'Add a fund' }) })
    await card.getByRole('button', { name: 'Add Fund' }).click()
    await expect(card.getByRole('alert')).toHaveText(/^Still needed: Fund name/)
    await expect(card.getByLabel('Fund name')).toBeFocused()
    await expect(card.getByText('Needed').first()).toBeVisible()
  })
})

test.describe('6 the option menu', () => {
  test('arrows move through it, Escape returns to the field, a press outside closes it', async ({ page }) => {
    await page.goto('/ux-playbook')
    const field = page.locator('[aria-haspopup=listbox]')
    await field.click()
    const search = page.getByLabel('Search options')
    await expect(search).toBeFocused()
    await search.fill('texsa')
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('option', { name: 'Texas' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(field).toBeFocused()
    await expect(page.getByRole('listbox')).toHaveCount(0)

    await field.click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.getByRole('heading', { name: 'UX playbook' }).click()
    await expect(page.getByRole('listbox')).toHaveCount(0)
  })

  test('removing a chip moves focus to the next chip, then back to the field', async ({ page }) => {
    await page.goto('/ux-playbook')
    const field = page.locator('[aria-haspopup=listbox]')
    for (const state of ['Texas', 'Ohio']) {
      await field.click()
      await page.getByLabel('Search options').fill(state)
      await page.getByRole('option', { name: state, exact: true }).click()
    }
    await page.getByRole('button', { name: 'Remove Texas', exact: true }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Remove Ohio', exact: true })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
  })
})
