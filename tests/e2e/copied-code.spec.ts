import { test, expect } from '@playwright/test'
import ts from 'typescript'

test('every gallery card copies a parseable TSX example for its own control and power', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/')
  const cards = page.locator('.demo')
  await expect(cards).toHaveCount(68)
  for (const card of await cards.all()) {
    const id = await card.getAttribute('data-id')
    const power = await card.locator('.mv-root').getAttribute('data-power')
    await card.locator('.caption').getByRole('button', { name: 'Copy code' }).click()
    await expect(card.locator('.copied')).toHaveText('Copied!')
    const code = await page.evaluate(() => navigator.clipboard.readText())
    const name = (
      {
        'primary-button': 'PowerButton',
        'toggle-switch': 'PowerSwitch',
        'range-slider': 'PowerSlider',
      } as Record<string, string>
    )[id!]
    expect(code).toContain(name ?? 'id="' + id + '"')
    expect(code).toContain('power="' + power + '"')
    const out = ts.transpileModule(code, {
      fileName: 'example.tsx',
      reportDiagnostics: true,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
    })
    expect(out.diagnostics, id!).toEqual([])
  }
})
