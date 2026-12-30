import { test, expect } from '@playwright/test'
test('intensity, sound, chaos and reduced flashing settings persist', async ({ page: p }) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    const original = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      const el = document.documentElement
      el.dataset.tones = String(Number(el.dataset.tones || 0) + 1)
      return original.call(this)
    }
  })
  await p.goto('/')
  const button = p.locator('.mv-activate')
  const canvases = p.locator('canvas[data-multiverse]')
  await button.click()
  await expect(canvases).toHaveCount(1)
  await expect(p.locator('html')).not.toHaveAttribute('data-tones', /.+/)
  await p.getByRole('button', { name: 'Enable sound', exact: true }).click()
  await expect(p.locator('html')).toHaveAttribute('data-tones', '1')
  const settings = p.getByRole('button', { name: 'Effect settings' })
  await settings.click()
  await p.getByLabel('Effect intensity').selectOption({ label: 'Off' })
  await p.getByLabel('Reduced flashing').check()
  await p.getByLabel('Chaos mode').selectOption('speed-force')
  await p.keyboard.press('Escape')
  await expect(canvases).toHaveCount(0)
  await button.click()
  await expect(canvases).toHaveCount(0)
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('data-off', 'true')
  await settings.click()
  await expect(p.getByLabel('Reduced flashing')).toBeChecked()
  await expect(p.getByLabel('Chaos mode')).toHaveValue('speed-force')
  await p.getByLabel('Effect intensity').selectOption({ label: 'Cinematic' })
  await p.keyboard.press('Escape')
  await button.click({ clickCount: 8 })
  await expect(canvases).toHaveCount(1)
  await expect(canvases).toHaveCount(0)
  expect(errors).toEqual([])
})
