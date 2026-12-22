import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  const url = process.argv[2] || 'http://127.0.0.1:5173/'
  await page.goto(url)
  await page.waitForSelector('#start')
  const capture = async (name, w, h) => {
    if (w) await page.setViewportSize({ width: w, height: h })
    await page.waitForTimeout(160)
    await page.screenshot({ path: '/tmp/moto-' + name + '.png' })
  }
  await capture('desktop', 1366, 768)
  const palette = await page.evaluate(() => {
    const c = document.querySelector('canvas')
    const data = c.getContext('2d').getImageData(0, c.height - 158, c.width, 146).data
    const colors = new Set()
    for (let i = 0; i < data.length; i += 4) colors.add((data[i] << 16) + (data[i + 1] << 8) + data[i + 2])
    return [...colors]
  })
  for (const color of [0xff3a23, 0x67ee46, 0x297bff, 0xffcd13, 0xe9904a])
    assert.ok(palette.includes(color), 'Missing color ' + color.toString(16))
  await capture('mobile', 390, 844)
  await capture('landscape', 844, 390)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.click('#helpBtn')
  await page.click('#continue')
  await page.click('#start')
  await page.keyboard.down('a')
  await page.waitForTimeout(5100)
  await capture('race')
  assert.ok(Number(await page.innerText('#speed')) > 0)
  await page.keyboard.press('Escape')
  assert.equal(await page.innerText('#heading'), '比赛暂停')
  await page.click('#back')
  assert.equal(await page.isVisible('#menu'), true)
  await page.close()
  const mobile = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  })
  mobile.on('pageerror', (e) => errors.push(e))
  await mobile.goto(url)
  await mobile.tap('#start')
  const session = await mobile.context().newCDPSession(mobile)
  const points = await mobile.locator('[data-key]').evaluateAll((buttons) =>
    buttons.map((btn) => {
      const { x, y, width, height } = btn.getBoundingClientRect()
      return { x: x + width / 2, y: y + height / 2 }
    }),
  )
  const touch = (type, ...ids) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: ids.map((id) => ({ ...points[id], id })) })
  await touch('touchStart', 5)
  await mobile.waitForFunction(() => Number(document.querySelector('#speed').innerText) > 40)
  await touch('touchStart', 5, 2)
  await mobile.waitForTimeout(250)
  assert.equal(await mobile.locator('.held').count(), 2)
  await mobile.screenshot({ path: '/tmp/moto-touch.png' })
  await touch('touchEnd')
  await mobile.waitForFunction(() => !document.querySelector('.held'))
  await mobile.close()
  // Replay an entire race in the offline bundle with a synthetic display clock.
  const offline = await browser.newPage()
  offline.on('pageerror', (e) => errors.push(e))
  await offline.addInitScript(() => {
    let tick = 0
    window.requestAnimationFrame = (callback) =>
      setTimeout(() => {
        tick = Math.max(tick + 100, performance.now())
        callback(tick)
      }, 1)
  })
  await offline.goto(new URL('../dist/moto-rush.html', import.meta.url).href)
  await offline.click('#start')
  await offline.keyboard.down('s')
  await offline.waitForSelector('#result', { timeout: 25000 })
  assert.match(await offline.innerText('#result'), /新纪录/)
  await offline.click('#continue')
  await offline.waitForSelector('#cue', { timeout: 2500 })
  assert.equal(await offline.isVisible('#result'), false)
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
