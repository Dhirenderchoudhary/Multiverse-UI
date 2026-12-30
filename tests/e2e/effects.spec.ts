import { expect, test, type Page } from '@playwright/test'
import { collections, themes } from '../../packages/ui/src/themes'

const names = { marvel: 'Marvel', dc: 'DC', anime: 'Anime' }
async function open(p: Page) {
  await p.goto('/effects')
  await p.getByRole('button', { name: 'Standalone effects' }).click()
}
/** Share of the preview that has something drawn on it. */
const drawn = (p: Page, name: string) =>
  p.getByRole('button', { name: 'Play ' + name, exact: true }).evaluate((stage) => {
    let most = 0
    for (const el of stage.querySelectorAll('canvas')) {
      const { data } = el.getContext('2d')!.getImageData(0, 0, el.width, el.height)
      let n = 0
      for (let i = 3; i < data.length; i += 64) if (data[i] > 40) n++
      most = Math.max(most, n / (data.length / 64))
    }
    return most
  })

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })
  test('a preview can be hidden and shown again without freezing the page', async ({ page: p }) => {
    const errors: Error[] = []
    p.on('pageerror', (error) => errors.push(error))
    await open(p)
    const shield = p.getByRole('button', { name: 'Play Star Shield' })
    await expect.poll(() => drawn(p, 'Star Shield')).toBeGreaterThan(0.03)
    await shield.evaluate(async (el) => {
      el.style.display = 'none'
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      el.style.display = ''
    })
    await expect.poll(() => drawn(p, 'Star Shield')).toBeGreaterThan(0.03)
    expect(errors).toEqual([])
  })

  test('every effect shows a still drawing of itself', async ({ page: p }) => {
    await open(p)
    for (const u of Object.keys(names) as (keyof typeof names)[]) {
      await p.getByRole('button', { name: names[u], exact: true }).click()
      await expect(p.locator('.fx-stage')).toHaveCount(collections[u].length)
      for (const power of collections[u])
        await expect.poll(() => drawn(p, themes[power].name), power).toBeGreaterThan(0.03)
    }
  })
})

test('a preview plays on hover, then rests on the same drawing', async ({ page: p }) => {
  await open(p)
  const stage = p.getByRole('button', { name: 'Play Star Shield' }),
    picture = () => stage.evaluate((el) => el.querySelector('canvas')!.toDataURL())
  await stage.scrollIntoViewIfNeeded()
  await p.mouse.move(2, 2)
  // It plays by itself the first time it is seen.
  await p.waitForTimeout(2500)
  const still = await picture()
  await stage.hover()
  await expect.poll(picture).not.toBe(still)
  await p.mouse.move(2, 2)
  await expect.poll(picture, { timeout: 5000 }).toBe(still)
})

test('an effect hits the page and puts every card back', async ({ page: p }) => {
  await open(p)
  await p.getByRole('button', { name: 'DC', exact: true }).click()
  const card = p.locator('.demo').filter({ hasText: 'Absolute Zero' }),
    act = p.locator('canvas[data-multiverse-act]')
  await card.scrollIntoViewIfNeeded()
  await card.getByLabel('Hit the whole page').click()
  await expect(act).not.toHaveCount(0)
  await expect(act).toHaveCount(0, { timeout: 9000 })
  await expect(p.locator('[data-mv-ghost]')).toHaveCount(0)
  expect(await p.locator('.demo').evaluateAll((all) => all.filter((el) => el.style.translate).length)).toBe(0)
})
