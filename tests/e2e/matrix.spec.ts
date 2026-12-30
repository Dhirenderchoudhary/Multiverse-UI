import { test, expect } from '@playwright/test'
import { collections, universes } from '../../packages/ui/src/themes'
test('render a burst and test each power across the full registry', async ({ page }) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  for (const [u, powers] of Object.entries(collections)) {
    await page
      .locator('.universes')
      .getByRole('button', { name: universes[u as keyof typeof universes] })
      .click()
    for (const power of powers) {
      await page.getByLabel('Power collection').selectOption(power)
      await expect(page.locator('.demo .mv-root[data-power="' + power + '"]')).toHaveCount(77)
      await page.locator('[data-id=primary-button] button.mv-activate:not([data-mv-ghost])').click()
      await page.waitForFunction(
        () => {
          const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-multiverse]')
          if (!canvas) return false
          const c = canvas.getContext('2d')!
          const b = document.querySelector('.mv-activate')!.getBoundingClientRect()
          const ratio = canvas.width / innerWidth
          const pixels = c.getImageData(
            (b.x - 40) * ratio,
            (b.y - 40) * ratio,
            (b.width + 80) * ratio,
            (b.height + 80) * ratio,
          ).data
          let n = 0
          for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 20 && ++n > 100) return true
          return false
        },
        null,
        { timeout: 4000 },
      )
      const result = await page.locator('.demo').evaluateAll((cards) =>
        cards.map((card) => {
          const el = card.querySelector('.mv-root')!,
            r = el.getBoundingClientRect()
          if (!r.width || !r.height) return null
          const x = r.x + r.width / 2,
            y = r.y + r.height / 2
          for (const type of ['pointerdown', 'pointerup'])
            el.dispatchEvent(
              new PointerEvent(type, { pointerType: 'touch', clientX: x, clientY: y, bubbles: true }),
            )
          return el.getAnimations({ subtree: true }).some(({ id }) => id === 'mv-move' || id === 'mv-spring')
        }),
      )
      expect(result.filter(Boolean).length, power).toBe(77)
    }
  }
  await expect(page.locator('canvas[data-multiverse]')).toHaveCount(0)
  expect(errors).toEqual([])
})
