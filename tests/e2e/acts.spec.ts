import { test, expect, type Page } from '@playwright/test'
import { collections, universes, themes } from '../../packages/ui/src/themes'
import type { Universe } from '../../packages/ui/src/types'

const act = (p: Page) => p.locator('canvas[data-multiverse-act]')
/** Everything a power could leave behind on the elements it touched. */
const state = (p: Page) =>
  p.evaluate(() => {
    const order = document.querySelector<HTMLElement>('.order')!
    return {
      // An empty attribute changes nothing, and an earlier act may have left one.
      html: order.innerHTML.replaceAll(' style=""', ''),
      style: order.style.cssText,
      page: document.documentElement.style.cssText,
      code: order.querySelector<HTMLInputElement>('.order-code')!.value,
      places: [...order.children].map((el) => {
        const b = el.getBoundingClientRect()
        return [b.x + scrollX, b.y + scrollY, b.width, b.height].map(Math.round)
      }),
    }
  })
/** Any key counts as being busy, so the front page does not play its opening power. */
async function quiet(p: Page) {
  await p.keyboard.press('Shift')
  await expect(act(p)).toHaveCount(0, { timeout: 9000 })
}
async function open(p: Page) {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('/')
  await p.locator('.demo').first().waitFor()
  await p.evaluate(() => document.fonts.ready)
  await quiet(p)
  return errors
}
for (const [u, list] of Object.entries(collections) as [Universe, readonly (keyof typeof themes)[]][]) {
  // Two tests per universe, so each stays well inside the time limit.
  const middle = Math.ceil(list.length / 2)
  for (const [part, powers] of [
    ['first', list.slice(0, middle)],
    ['other', list.slice(middle)],
  ] as const)
    test(`the ${part} half of the ${u} powers puts the page back`, async ({ page: p }) => {
      const errors = await open(p)
      const button = p.getByRole('button', { name: universes[u], exact: true })
      await button.click()
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await quiet(p)
      await p.getByLabel('Discount code').fill('TEN')
      await expect(p.locator('body > canvas')).toHaveCount(0, { timeout: 7000 })
      const before = await state(p)
      for (const power of powers) {
        await p.locator('.arsenal').getByRole('button', { name: themes[power].name, exact: true }).click()
        await expect(act(p), power).toHaveCount(2)
        await expect(act(p), power).toHaveCount(0, { timeout: 9000 })
        expect(await state(p), power).toEqual(before)
      }
      expect(errors).toEqual([])
    })
}
test('a second power takes over cleanly from the first', async ({ page: p }) => {
  const errors = await open(p)
  const before = await state(p)
  const powers = p.locator('.arsenal button')
  for (const i of [0, 2, 8, 2]) {
    await powers.nth(i).click()
    await expect(act(p)).toHaveCount(2)
    await p.waitForTimeout(450)
  }
  await expect(act(p)).toHaveCount(0, { timeout: 9000 })
  expect(await state(p)).toEqual(before)
  expect(errors).toEqual([])
})
test('a held control unleashes its power on the grid, a click only nudges it', async ({ page: p }) => {
  const errors = await open(p)
  const button = p.locator('[data-id=primary-button] .mv-activate')
  await button.scrollIntoViewIfNeeded()
  const cards = () =>
    p.locator('.demo').evaluateAll((els) => els.map((el) => (el as HTMLElement).style.cssText))
  const before = await cards()
  await button.click()
  await expect(act(p)).toHaveCount(2)
  await expect(act(p)).toHaveCount(0, { timeout: 2500 })
  await button.hover()
  await p.mouse.down()
  await p.waitForTimeout(800)
  await p.mouse.up()
  await expect(act(p)).toHaveCount(2)
  await p.waitForTimeout(500)
  await expect(act(p)).toHaveCount(2)
  await expect(act(p)).toHaveCount(0, { timeout: 9000 })
  expect(await cards()).toEqual(before)
  expect(errors).toEqual([])
})
test('reduced motion leaves the page alone', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  const errors = await open(p)
  await p.locator('.arsenal button').nth(2).click()
  await p.waitForTimeout(600)
  await expect(act(p)).toHaveCount(0)
  expect(errors).toEqual([])
})
test('a control still takes a click while its move carries it away', async ({ page: p }) => {
  const errors = await open(p)
  await p.getByRole('button', { name: 'DC', exact: true }).click()
  await quiet(p)
  await p.getByLabel('Power collection').selectOption('speed-force')
  const toggle = p.locator('[data-id=toggle-switch] [role=switch]:not([data-mv-ghost])')
  await toggle.scrollIntoViewIfNeeded()
  await expect(act(p)).toHaveCount(0, { timeout: 9000 })
  const was = await toggle.getAttribute('aria-checked')
  const b = (await toggle.boundingBox())!
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await p.mouse.down()
  await p.mouse.up()
  await expect(toggle).not.toHaveAttribute('aria-checked', was!)
  await p.waitForTimeout(170)
  await p.mouse.down()
  await p.mouse.up()
  await expect(toggle).toHaveAttribute('aria-checked', was!)
  await expect(p.locator('[data-id=toggle-switch] [data-mv-ghost]')).toHaveCount(0, { timeout: 4000 })
  expect(errors).toEqual([])
})
test('a moving button takes a click on its own spot, but not beside it', async ({ page: p }) => {
  const errors = await open(p)
  await p.getByRole('button', { name: 'DC', exact: true }).click()
  await quiet(p)
  await p.getByLabel('Power collection').selectOption('ocean-king')
  const root = p.locator('[data-id=magnetic-button] .mv-root')
  const button = root.locator('.mv-mag-btn:not([data-mv-ghost] *)')
  await button.scrollIntoViewIfNeeded()
  await expect(act(p)).toHaveCount(0, { timeout: 9000 })
  await button.evaluate((b) =>
    b.addEventListener('click', () => (b.dataset.taps = `${+(b.dataset.taps ?? 0) + 1}`)),
  )
  const b = (await button.boundingBox())!
  const x = b.x + b.width / 2
  // Stops the move at the point where the button has sunk below its own top edge.
  const sink = () =>
    root.evaluate((r) => {
      const moves = r.getAnimations({ subtree: true }).filter((a) => a.id === 'mv-move')
      for (const a of moves) {
        a.pause()
        a.currentTime = 90
      }
      return moves.length
    })
  await p.mouse.click(x, b.y + 5)
  await expect(button).toHaveAttribute('data-taps', '1')
  expect(await sink()).toBeGreaterThan(0)
  expect(
    await button.evaluate((e, [x, y]) => e.contains(document.elementFromPoint(x, y)), [x, b.y + 5]),
  ).toBe(false)
  await p.mouse.down()
  await p.mouse.up()
  await expect(button).toHaveAttribute('data-taps', '2')
  await p.waitForTimeout(2500)
  await p.mouse.click(x, b.y + b.height / 2)
  await expect(button).toHaveAttribute('data-taps', '3')
  expect(await sink()).toBeGreaterThan(0)
  await p.mouse.click(x, b.y - 18)
  await expect(button).toHaveAttribute('data-taps', '3')
  expect(errors).toEqual([])
})
test('the front page plays one power by itself, unless the visitor is busy', async ({ page: p }) => {
  await p.goto('/')
  await expect(act(p)).toHaveCount(2, { timeout: 6000 })
  await p.reload()
  await p.locator('.arsenal').waitFor()
  await p.keyboard.press('Shift')
  await p.waitForTimeout(1600)
  await expect(act(p)).toHaveCount(0)
})
test('controls with several parts hold still, and text fields only take the cursor', async ({ page: p }) => {
  const errors = await open(p)
  await p.getByLabel('Power collection').selectOption('web-slinger')
  for (const id of ['star-rating', 'pagination', 'animated-tabs', 'segmented-control', 'number-stepper']) {
    const parts = p.locator(`[data-id=${id}] .mv-root :is(button:not([aria-disabled=true]), label):visible`)
    await parts.first().scrollIntoViewIfNeeded()
    const last = parts.last()
    const at = (await last.boundingBox())!
    await parts.first().click()
    for (let i = 0; i < 6; i++) {
      const now = (await last.boundingBox())!
      expect(Math.hypot(now.x - at.x, now.y - at.y), id).toBeLessThan(6)
      await p.waitForTimeout(50)
    }
  }
  const field = p.locator('[data-id=text-input] input')
  await field.click()
  await p.keyboard.type('a')
  await expect(field).toHaveValue(/a/)
  await expect(p.locator('canvas[data-multiverse-under]')).toHaveCount(0, { timeout: 3000 })
  expect(errors).toEqual([])
})
test('a new click ends a power that has the page', async ({ page: p }) => {
  await open(p)
  const before = await state(p)
  await p.locator('.arsenal button').nth(2).click()
  await expect(act(p)).toHaveCount(2)
  await p.waitForTimeout(700)
  await p.mouse.click(8, 500)
  await expect(act(p)).toHaveCount(0, { timeout: 300 })
  expect(await state(p)).toEqual(before)
})
