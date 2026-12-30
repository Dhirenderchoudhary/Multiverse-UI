import { test, expect } from '@playwright/test'
test('render, play, restyle, copy and download the lettering', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/effects')
  const gallery = page.getByRole('region', { name: 'Comic Lettering' })
  const words = gallery.locator('.mv-lettering')
  await expect(words).toHaveCount(58)
  for (const word of await words.all()) {
    await word.click()
    await expect(word.locator('svg')).toBeVisible()
  }
  await page.getByRole('button', { name: 'Color #3cc8e8' }).click()
  await page.getByRole('slider', { name: /Size/ }).fill('340')
  await page.getByRole('slider', { name: /Speed/ }).fill('1.5')
  const card = page.locator('.lt-card').first()
  await card.getByLabel('Replay BOOM!').click()
  await card.getByLabel('Copy SVG').click()
  const svg = await page.evaluate(() => navigator.clipboard.readText())
  expect(svg).toContain('#3cc8e8')
  expect(svg).toContain('width="340"')
  expect(svg).toContain('--mv-lettering-speed:1.5')
  expect(svg).toContain('@keyframes mv-lettering-')
  expect(
    await page.evaluate(
      (xml) =>
        new DOMParser().parseFromString(xml, 'image/svg+xml').querySelector('parsererror')?.textContent ??
        'ok',
      svg,
    ),
  ).toBe('ok')
  const [file] = await Promise.all([page.waitForEvent('download'), card.getByLabel('Download SVG').click()])
  const { readFile } = await import('node:fs/promises')
  expect(await readFile(await file.path(), 'utf8')).toBe(svg)
  await card.getByLabel('Copy component code').click()
  const snippet = await page.evaluate(() => navigator.clipboard.readText())
  expect(snippet).toContain('import { ComicWord }')
  expect(snippet).toContain('speed={1.5}')
  await page.getByRole('button', { name: /日本語/ }).click()
  await expect(words).toHaveCount(24)
  expect(errors).toEqual([])
})
