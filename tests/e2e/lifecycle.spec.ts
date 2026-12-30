import { test, expect } from '@playwright/test'

test('repeated bursts release overlays, frame callbacks and event listeners', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  await page.goto('/')
  const button = page.locator('html[data-off=false] .mv-activate')
  await button.waitFor()
  async function burst() {
    await button.evaluate((el) => {
      for (let i = 0; i < 30; i++) {
        const r = el.getBoundingClientRect()
        for (const type of ['pointerdown', 'pointerup'])
          el.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              clientX: r.x + 30 + i,
              clientY: r.y + 20,
              pointerType: 'mouse',
            }),
          )
      }
    })
    const overlay = page.locator('canvas[data-multiverse]')
    await expect(overlay).toHaveCount(1)
    await expect(overlay).toHaveCount(0)
    await expect.poll(() => button.evaluate((e) => e.parentElement!.getAnimations().length)).toBe(0)
    await cdp.send('HeapProfiler.collectGarbage')
    const data = await cdp.send('Performance.getMetrics')
    const get = (name: string) => data.metrics.find((m) => m.name === name)!.value
    return { nodes: get('Nodes'), listeners: get('JSEventListeners'), heapBytes: get('JSHeapUsedSize') }
  }
  const start = await burst()
  await burst()
  await burst()
  const finish = await burst()
  console.log('After warmup and after another 90 bursts', { start, finish })
  expect(finish.listeners).toBeLessThanOrEqual(start.listeners + 5)
  expect(finish.nodes).toBeLessThanOrEqual(start.nodes + 20)
  expect(finish.heapBytes).toBeLessThan(start.heapBytes + 2 * 1024 * 1024)
  await cdp.detach()
})
