import { expect, test } from '@playwright/test'

for (const [name, width, height] of [
  ['desktop', 1360, 860],
  ['small desktop', 1180, 800],
  ['tablet', 900, 860],
  ['phone', 390, 844],
  ['small phone', 320, 700],
] as const)
  test(`filters stay in reach on a ${name}`, async ({ page: p }) => {
    await p.setViewportSize({ width, height })
    await p.goto('/')
    await p.locator('html[data-off=false] .demo').first().waitFor()
    await p.keyboard.press('Shift')
    await p
      .locator('.grid-cards')
      .evaluate((grid) => Promise.all(grid.getAnimations().map((a) => a.finished)))
    const dock = p.locator('.dock'),
      worlds = p.getByRole('group', { name: 'Switch universe' })
    await expect(worlds).toHaveCount(0)
    await p.evaluate(() => scrollTo(0, 4000))
    await expect(worlds).toBeVisible()
    expect(Math.abs((await dock.boundingBox())!.y)).toBeLessThan(2)
    // Everything in the bar fits next to each other. Only the categories may scroll.
    const spill = await dock.evaluate((bar) => {
      const edge = bar.getBoundingClientRect().right + 1
      return [...bar.children, ...bar.querySelectorAll('.filters-end > *')].filter(
        (el) => el.getBoundingClientRect().right > edge,
      ).length
    })
    expect(spill).toBe(0)
    expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

    // Another universe keeps the place on the page.
    const seen = await p.evaluate(() => {
      const card = [...document.querySelectorAll<HTMLElement>('.grid-cards .demo')].find(
        (el) => el.getBoundingClientRect().top > 130,
      )!
      return { id: card.dataset.id, y: card.getBoundingClientRect().y }
    })
    await worlds.getByRole('button', { name: 'Switch to DC' }).focus()
    expect(await p.locator(`[data-id=${seen.id}]`).boundingBox()).toHaveProperty('y', seen.y)
    await worlds.getByRole('button', { name: 'Switch to DC' }).click()
    await expect(p.locator('html')).toHaveAttribute('data-world', 'dc')
    await expect
      .poll(async () => Math.abs((await p.locator(`[data-id=${seen.id}]`).boundingBox())!.y - seen.y))
      .toBeLessThan(120)

    // A filter starts at its first result.
    await dock.locator('.categories').getByText('Feedback', { exact: true }).click()
    const found = p.locator('.found h2')
    await expect(found).toHaveText(/^\d+ feedback controls$/)
    const [bar, title] = [(await dock.boundingBox())!, (await found.boundingBox())!]
    expect(title.y).toBeGreaterThanOrEqual(bar.y + bar.height)
    expect(title.y).toBeLessThan(height)
    await p.getByRole('button', { name: 'Clear filters' }).click()
    await expect(p.locator('.demo')).toHaveCount(77)
  })

test('filters survive a visit to another page, and the count says what was found', async ({ page: p }) => {
  await p.goto('/')
  await p.locator('.demo').first().waitFor()
  await p.locator('.categories').getByText('Sliders', { exact: true }).click()
  const count = await p.locator('.demo').count()
  await expect(p.locator('.found h2')).toHaveText(`${count} sliders`)
  await p.locator('.nav').getByText('Documentation').click()
  await expect(p.getByRole('heading', { name: 'Installation' })).toBeVisible()
  await p.locator('.nav').getByText('Gallery').click()
  await expect(p.locator('.found h2')).toHaveText(`${count} sliders`)
  await p.locator('.demo h2').first().click()
  await expect(p.locator('dialog[open]')).toBeVisible()
  await p.keyboard.press('Escape')
  await p.getByRole('button', { name: 'Search everything' }).click()
  await expect(p.getByLabel('Commands')).toBeFocused()
})
