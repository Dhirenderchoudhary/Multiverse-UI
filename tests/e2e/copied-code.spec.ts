import { test, expect, type Locator } from '@playwright/test'
import ts from 'typescript'
import { collections, themes, universes } from '../../packages/ui/src/themes'

async function copy(button: Locator) {
  await button.click()
  await expect(button).toContainText('Copied!')
  return button.page().evaluate(() => navigator.clipboard.readText())
}

test('every gallery prompt matches its component, power and code', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/')
  const cards = page.locator('.demo')
  await expect(cards).toHaveCount(68)
  for (const card of await cards.all()) {
    const id = await card.getAttribute('data-id')
    const power = await card.locator('.mv-root').getAttribute('data-power')
    const caption = card.locator('.caption')
    const code = await copy(caption.getByLabel('Copy code'))
    const prompt = await copy(caption.getByLabel('Copy prompt', { exact: true }))
    expect(prompt).toContain(await caption.locator('h2').textContent())
    expect(prompt).toContain('npm install @multiverse-ui/react')
    expect(prompt).toContain('```tsx\n' + code + '\n```')
    const preview = new URL(prompt.match(/https?:\/\/\S+\/playground\?\S+/)![0])
    expect(preview.searchParams.get('component')).toBe(id)
    expect(preview.searchParams.get('power')).toBe(power)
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

test('a denied clipboard shows an error and allows retry', async ({ page, context }) => {
  await page.goto('/playground')
  await page.locator('html[data-off=false]').waitFor()
  const action = page.getByRole('button', { name: 'Copy prompt' })
  await context.clearPermissions()
  await context.grantPermissions([])
  await action.click()
  await expect(action).toHaveText('Copy failed')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  expect(await copy(action)).toContain(await page.locator('.bench code').textContent())
})

test('each power icon copies its displayed artwork and color', async ({ page }) => {
  await page.goto('/')
  for (const [key, powers] of Object.entries(collections)) {
    await page.getByRole('button', { name: universes[key as keyof typeof universes], exact: true }).click()
    for (const [index, power] of powers.entries()) {
      const icon = page
        .locator('.demo')
        .nth(index)
        .getByRole('button', { name: /^Copy icon prompt/ })
      const prompt = await copy(icon)
      expect(prompt).toContain(themes[power].name)
      expect(prompt).toContain(themes[power].primary)
      expect(prompt).toContain('lucide-react')
      if (power === 'arc-reactor') expect(prompt).toContain('Atom')
    }
  }
})

test('expanded and documentation prompts track the selected example', async ({ page }) => {
  await page.goto('/?component=icon-button&power=chakra')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Copy prompt', { exact: true }).press('Enter')
  await expect(dialog.getByRole('status')).toHaveText('Copied!')
  const prompt = await page.evaluate(() => navigator.clipboard.readText())
  expect(prompt).toContain(await dialog.locator('code').textContent())
  expect(prompt).toContain('id="icon-button"')
  expect(prompt).toContain('power="chakra"')

  await page.goto('/docs')
  await page.locator('.documentation .stack select').first().selectOption({ label: 'Toggle Switch' })
  const example = page.locator('.source').filter({ hasText: '<PowerSwitch' }).first()
  expect(await copy(example.getByLabel('Copy prompt'))).toContain(await example.locator('code').textContent())
})

test('standalone prompts include each effect and the matching SVG', async ({ page }) => {
  await page.goto('/effects')
  await page.getByRole('button', { name: 'Standalone effects' }).click()
  for (const [key, powers] of Object.entries(collections)) {
    await page.getByRole('button', { name: universes[key as keyof typeof universes], exact: true }).click()
    const cards = page.locator('.demo')
    await expect(cards).toHaveCount(powers.length)
    for (const card of await cards.all()) {
      const code = await copy(card.getByLabel('Copy code'))
      const prompt = await copy(card.getByLabel('Copy prompt'))
      expect(prompt).toContain(code)
      expect(prompt).toContain(await card.locator('.stage svg').evaluate((el) => el.outerHTML))
    }
  }
})
