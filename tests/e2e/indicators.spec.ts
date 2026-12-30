import { test, expect } from '@playwright/test'
test('interactive indicators support keyboard activation and pause', async ({ page }) => {
  await page.goto('/')
  for (const id of ['progress-bar', 'circular-progress']) {
    const el = page.locator('[data-id="' + id + '"]')
    const bar = el.getByRole('progressbar')
    const before = await bar.getAttribute('aria-valuenow')
    await el.getByRole('button', { name: 'Advance progress' }).press('Enter')
    await expect(bar).not.toHaveAttribute('aria-valuenow', before!)
  }
  await page.getByRole('button', { name: 'Pause loading' }).press('Space')
  await expect(page.locator('.mv-spin-art')).toHaveCSS('animation-play-state', 'paused')
  await page.getByRole('button', { name: 'Change status' }).click()
  await expect(page.locator('.mv-av')).toHaveAttribute('data-status', 'away')
  await page.getByRole('button', { name: 'Add notification', exact: true }).click()
  await expect(page.locator('.mv-badge-text')).toHaveText('1')
})
