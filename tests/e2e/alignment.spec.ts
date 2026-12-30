import { test, expect } from '@playwright/test'

for (const universe of ['Marvel', 'DC', 'Anime'])
  test(`${universe} cards and icons line up`, async ({ page: p }) => {
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await p.goto('/')
    await p.locator('html[data-off=false] .demo').first().waitFor()
    if (universe !== 'Marvel') await p.getByRole('button', { name: universe, exact: true }).click()
    await p.evaluate(() => document.fonts.ready)
    const off = await p.evaluate(() => {
      const bad: string[] = []
      const mid = (r: DOMRect) => [r.x + r.width / 2, r.y + r.height / 2] as const
      // An icon alone in its button sits in the middle of it.
      for (const b of document.querySelectorAll('.demo .mv-c button, .demo button.mv-c')) {
        const icons = [...b.querySelectorAll('svg')].filter((s) => s.getBoundingClientRect().width)
        if (icons.length !== 1 || b.textContent!.trim()) continue
        const [x, y] = mid(b.getBoundingClientRect()),
          [ix, iy] = mid(icons[0]!.getBoundingClientRect())
        if (Math.hypot(ix - x, iy - y) > 1)
          bad.push(`${b.className || b.getAttribute('aria-label')}: icon off by ${ix - x}, ${iy - y}`)
      }
      // Cards of one row share the line between picture and caption.
      const lines = new Map<string, number>()
      for (const d of document.querySelectorAll<HTMLElement>('.demo')) {
        const row = d.parentElement!.className + Math.round(d.getBoundingClientRect().y),
          line = d.querySelector('.caption')!.getBoundingClientRect().y
        if (Math.abs((lines.get(row) ?? line) - line) > 0.5) bad.push(`${d.dataset.id}: caption line`)
        lines.set(row, line)
      }
      // The heart sits level with the power's name.
      for (const s of document.querySelectorAll('.demo .stage')) {
        const by =
          mid(s.querySelector('.fave svg')!.getBoundingClientRect())[1] -
          mid(s.querySelector('.power-label .tool')!.getBoundingClientRect())[1]
        if (Math.abs(by) > 2) bad.push(`${s.parentElement!.dataset.id}: heart off by ${by}`)
      }
      const nav = mid(document.querySelector('.header .nav')!.getBoundingClientRect())[0]
      if (Math.abs(nav - mid(document.querySelector('.header')!.getBoundingClientRect())[0]) > 1)
        bad.push('header links')
      return bad
    })
    expect(off).toEqual([])
  })

test('power names stay on one line on a phone', async ({ page: p }) => {
  await p.setViewportSize({ width: 360, height: 800 })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto('/')
  await p.locator('html[data-off=false] .demo').first().waitFor()
  for (const universe of ['Marvel', 'DC', 'Anime']) {
    await p.getByRole('button', { name: universe, exact: true }).click()
    await p.locator(`.stage[data-universe='${universe.toLowerCase()}']`).first().waitFor()
    await p.evaluate(() => document.fonts.ready)
    const bad = await p.evaluate(() =>
      [...document.querySelectorAll('.demo .stage')].flatMap((s) => {
        const tool = s.querySelector('.power-label .tool')!,
          name = [...tool.childNodes].find((n) => n.nodeType === 3 && n.textContent!.trim())!,
          range = document.createRange()
        range.selectNodeContents(name)
        const heart = s.querySelector('.fave svg')!.getBoundingClientRect().left,
          end = Math.max(...[...tool.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right))
        return range.getClientRects().length > 1 || end > heart ? [name.textContent] : []
      }),
    )
    expect(bad).toEqual([])
  }
})

test('the lettering toolbar keeps to even rows', async ({ page: p }) => {
  await p.goto('/effects')
  for (const [width, rows] of [
    [1280, 1],
    [1024, 2],
    [768, 2],
  ] as const) {
    await p.setViewportSize({ width, height: 900 })
    await expect
      .poll(() =>
        p.locator('.lt-bar').evaluate(
          (bar) =>
            new Set(
              [...bar.children].map((c) => {
                const r = c.getBoundingClientRect()
                return Math.round(r.y + r.height / 2)
              }),
            ).size,
        ),
      )
      .toBe(rows)
  }
})
