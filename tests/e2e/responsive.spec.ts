import { test, expect } from '@playwright/test'

test('the GitHub menu links to the author and npm instructions on desktop and mobile', async ({ page }) => {
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await page.locator('html[data-off=false]').waitFor()
    if (width === 320)
      await page.locator('header').getByRole('button', { name: 'Navigation', exact: true }).click()
    await page.getByRole('button', { name: 'GitHub', exact: true }).click()
    const dialog = page.getByRole('dialog')
    const repository = dialog.getByRole('link', { name: 'Multiverse UI on GitHub' })
    await expect(repository).toHaveAttribute(
      'href',
      process.env.NEXT_PUBLIC_REPOSITORY_URL || 'https://github.com/Dhirenderchoudhary/Multiverse-UI',
    )
    await expect(repository).toHaveAttribute('target', '_blank')
    const profile = dialog.getByRole('link', { name: '@Dhirenderchoudhary' })
    await expect(profile).toBeVisible()
    await expect(profile).toHaveAttribute('href', 'https://github.com/Dhirenderchoudhary')
    await expect(profile).toHaveAttribute('target', '_blank')
    await page.evaluate(() => document.fonts.ready)
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await expect(dialog.locator('a[download]')).toHaveCount(0)
    await dialog.getByRole('link', { name: 'Installation instructions' }).click()
    await expect(page.getByText('npm install @multiverse-ui/react', { exact: true })).toBeVisible()
  }
})

test('narrow screens keep every page within the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  for (const path of ['/effects', '/playground', '/docs', '/?component=toggle-switch&power=chakra']) {
    await page.goto(path)
    await page
      .locator(
        path === '/effects'
          ? '.mv-lettering'
          : path === '/docs'
            ? '.api-types'
            : path === '/playground'
              ? '.studio'
              : 'dialog[open]',
      )
      .first()
      .waitFor()
    await page.evaluate(() => document.fonts.ready)
    expect
      .soft(await page.evaluate(() => document.documentElement.scrollWidth), path)
      .toBeLessThanOrEqual(320)
  }
  await expect(page.locator('dialog .mv-root')).toHaveAttribute('data-power', 'chakra')
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
})
test('the documentation follows the selected component signature', async ({ page }) => {
  await page.goto('/docs')
  // A choice made before the page is interactive is lost, so the first one is repeated until it takes.
  await expect(async () => {
    await page.locator('.documentation .stack select').first().selectOption({ label: 'Toggle Switch' })
    await expect(page.locator('.api-types')).toContainText('onCheckedChange', { timeout: 500 })
  }).toPass({ timeout: 8000 })
  await expect(page.locator('.api-types')).toContainText('boolean')
  await page.locator('.documentation .stack select').first().selectOption({ label: 'File upload' })
  await expect(page.locator('.api-types')).toContainText('onFiles')
})
test('cursor trails release their shared drawing surface', async ({ page }) => {
  await page.goto('/')
  await page.locator('html[data-off=false] .demo').first().waitFor()
  await page.mouse.move(30, 110)
  await page.mouse.move(400, 125, { steps: 15 })
  await expect(page.locator('canvas[data-multiverse]')).toHaveCount(1)
  await expect(page.locator('canvas[data-multiverse]')).toHaveCount(0)
})
test('the notification panel fits above a trigger near the bottom edge', async ({ page }) => {
  await page.goto('/')
  const bell = page.locator('html[data-off=false] .mv-bell-btn')
  await bell.waitFor()
  await page.evaluate(() => document.fonts.ready)
  await bell.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - window.innerHeight + 90))
  await bell.click()
  const panel = page.locator('.mv-bell-panel')
  await expect(panel).toBeVisible()
  await expect.poll(() => panel.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true)
  await panel.getByText('Mark all read').click()
  await expect(bell).toHaveAccessibleName('Notifications, 0 unread')
})
