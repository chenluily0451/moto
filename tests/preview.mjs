// Inspect the graphics backend and measure actual display frames during the first jump.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.MOTO_BROWSER || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 840 } })
  await page.goto(process.argv[2] || new URL('../dist/moto-rush.html', import.meta.url).href)
  await page.waitForSelector('canvas[data-ready=true]')
  const gpu = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL 2'
  })
  await page.screenshot({ path: '/tmp/three-grid.png' })
  await page.click('#start')
  await page.waitForFunction(() => Number(document.querySelector('#speed').innerText) > 30)
  const fps = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const t = performance.now()
        let frames = 0
        function sample() {
          frames++
          if (performance.now() - t < 3000) requestAnimationFrame(sample)
          else resolve((frames * 1000) / (performance.now() - t))
        }
        requestAnimationFrame(sample)
      }),
  )
  await page.screenshot({ path: '/tmp/three-run.png' })
  console.log({ gpu, fps })
  assert.equal(await page.evaluate(() => document.querySelector('canvas').getContext('webgl2').getError()), 0)
} finally {
  await browser.close()
}
