import { test, expect } from '@playwright/test'

test('checkout items, preview controls and sticky filters fit across breakpoints', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('html[data-off=false] .demo').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [280, 620],
    [320, 568],
    [568, 320],
    [681, 920],
    [768, 1024],
    [991, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => scrollTo(0, 2800))
    await expect(page.locator('.dock[data-stuck]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Favorites', exact: true })).toBeInViewport()
    const overflow = await page.evaluate(() => {
      const bad = [...document.querySelectorAll('.order-item, .dock, .demo')].filter(
        (element) => element.scrollWidth > element.clientWidth + 1,
      )
      return bad.map((element) => element.getAttribute('data-id') ?? element.className)
    })
    expect.soft(overflow, String(width)).toEqual([])
    const bar = await page.locator('.dock').boundingBox()
    expect(bar!.height).toBeLessThan(height / 4)
  }
})

test('a small phone can search, compare previews and rotate without losing the dialog', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.locator('html[data-off=false] .demo').first().waitFor()
  await page.locator('[data-id=toggle-switch]').scrollIntoViewIfNeeded()
  const search = page.locator('.dock[data-stuck] input')
  await search.fill('gauntlet')
  await expect(page.locator('.demo')).toHaveCount(1)
  await page.getByLabel('Expand preview').click()
  const modal = page.getByRole('dialog', { name: 'Stone gauntlet' })
  await modal.getByRole('button', { name: 'Compare' }).click()
  await expect(modal.locator('.stage')).toHaveCount(3)
  const snap = modal.locator('.mv-gauntlet-snap').last()
  for (const [width, height] of [
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => modal.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    if (width === 320) await snap.click()
    await expect(snap).toHaveText('Snap')
  }
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Search components', { exact: true })).toHaveValue('gauntlet')
})

test('a large playground preview stays usable in fullscreen on a short phone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/playground?component=stone-gauntlet&size=1.8')
  const snap = page.locator('.studio .mv-gauntlet-snap')
  await expect(snap).toHaveText('Add all')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const open = page.getByLabel('Fullscreen preview')
  await open.click()
  const close = page.getByLabel('Exit fullscreen')
  await expect(close).toBeFocused()
  await page.setViewportSize({ width: 568, height: 320 })
  await snap.click()
  await expect(snap).toHaveText('Snap')
  await expect(close).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await expect(snap).toHaveText('Snap')
})

test('mobile tuning keeps the preview in sight and toast actions inside it', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/playground?component=error-toast')
  const stage = page.locator('.studio')
  const gravity = page.getByRole('slider', { name: 'Gravity', exact: true })
  await gravity.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await gravity.press('ArrowRight')
  await expect(gravity).toBeInViewport()
  const preview = (await stage.boundingBox())!
  expect(Math.abs(preview.y)).toBeLessThan(1)
  expect(preview.y + preview.height).toBeLessThan((await gravity.boundingBox())!.y)
  await stage.locator('.mv-toast-trigger').click()
  const toast = stage.locator('.mv-toast')
  await expect(toast).toBeVisible()
  const box = (await stage.boundingBox())!
  const notice = (await toast.boundingBox())!
  expect(notice.y).toBeGreaterThanOrEqual(box.y)
  expect(notice.y + notice.height).toBeLessThanOrEqual(box.y + box.height)
  await toast.getByRole('button', { name: 'Retry' }).click()
  await expect(toast).toHaveCount(0)
})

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
