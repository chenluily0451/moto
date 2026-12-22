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
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [667, 320],
    [844, 390],
  ]) {
    await mobile.setViewportSize({ width, height })
    await mobile.waitForFunction(() => {
      const canvas = document.querySelector('#screen')
      return canvas.getContext('2d').getImageData(canvas.width/2, 0, 1, 1).data[2] > 100
    })
    const keys = await mobile
      .locator('[data-key]')
      .evaluateAll((buttons) => buttons.map((btn) => btn.getBoundingClientRect().toJSON()))
    for (const key of keys)
      assert.ok(
        key.width >= 44 && key.height >= 44 && key.left >= 0 && key.right <= width && key.bottom <= height,
      )
    for (const i of [0, 4]) {
      assert.equal(keys[i].x, keys[i + 1].x)
      assert.ok(keys[i].bottom < keys[i + 1].top)
    }
    await mobile.screenshot({ path: '/tmp/moto-layout-' + width + '.png' })
  }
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
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [
      { ...points[4], id: 5 },
      { ...points[2], id: 2 },
    ],
  })
  await mobile.waitForSelector('[data-key=KeyS].held', { timeout: 2000 })
  assert.equal(await mobile.locator('[data-key=KeyA].held').count(), 0)
  await touch('touchMove', 5, 2)
  await mobile.waitForSelector('[data-key=KeyA].held', { timeout: 2000 })
  assert.equal(await mobile.locator('[data-key=KeyS].held').count(), 0)
  await touch('touchEnd')
  await mobile.waitForFunction(() => !document.querySelector('.held'))
  await mobile.close()
  // Replay an entire race in the offline bundle with a synthetic display clock.
  const offline = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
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
  await offline.waitForFunction(() => document.querySelector('#timer').textContent >= '00:07.50')
  await offline.screenshot({ path: '/tmp/moto-wall.png' })
  await offline.waitForSelector('#result', { timeout: 25000 })
  assert.match(await offline.innerText('#result'), /新纪录/)
  assert.match(await offline.innerText('#result'), /绊倒对手 \d+ 次/)
  await offline.click('#continue')
  await offline.waitForSelector('#cue', { timeout: 2500 })
  assert.equal(await offline.isVisible('#result'), false)
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
