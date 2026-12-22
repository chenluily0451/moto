import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'

const browser = await chromium.launch(process.env.MOTO_BROWSER ? { channel: process.env.MOTO_BROWSER } : {})
const url = process.argv[2] || 'http://127.0.0.1:5173/'
const errors = []
const mobileSize = { width: 844, height: 390 }
async function open(options = {}, target = url, prepare) {
  const page = await browser.newPage(options)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.location().url.slice(0, 128) + ' ' + m.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() >= 400) console.error(r.status(), r.url().slice(0, 128))
  })
  if (prepare) await prepare(page)
  await page.goto(target)
  await page.waitForSelector('#screen[data-renderer=webgl2][data-ready=true]', { timeout: 20000 })
  return page
}

async function capture(page, name) {
  const shot = await page.screenshot({ path: '/tmp/moto-' + name + '.png' })
  const { data, width, height } = PNG.sync.read(shot)
  const palette = new Set()
  for (let i = Math.floor(width * height * 0.25) * 4; i < width * height * 0.78 * 4; i += 28)
    palette.add((data[i] << 16) + (data[i + 1] << 8) + data[i + 2])
  assert.ok(palette.size > 900, name + ' appears blank or missing texture detail')
}

try {
  const page = await open({ viewport: { width: 1440, height: 840 } })
  await capture(page, 'desktop')
  assert.equal(await page.locator('[data-key=KeyA]').count(), 0)
  await page.click('#helpBtn')
  await page.click('#continue')
  await page.click('#start')
  // No user input should be necessary after the starting lights.
  await page.waitForFunction(() => Number(document.querySelector('#speed').innerText) > 40)
  await page.keyboard.down('s')
  await page.waitForFunction(() => parseFloat(document.querySelector('#heat').style.width) > 10)
  await page.keyboard.up('s')
  await capture(page, 'race')
  await page.keyboard.press('Escape')
  assert.equal(await page.innerText('#heading'), '比赛暂停')
  await page.click('#back')
  assert.ok(await page.isVisible('#menu'))
  await page.close()

  const mobile = await open({ hasTouch: true, isMobile: true, viewport: mobileSize })
  for (const [width, height] of [
    [320, 568],
    [360, 800],
    [390, 844],
    [568, 320],
    [667, 320],
    [844, 390],
  ]) {
    await mobile.setViewportSize({ width, height })
    // Allow ResizeObserver and the next WebGL frame to finish before taking a screenshot.
    await mobile.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
    const keys = await mobile
      .locator('[data-key]')
      .evaluateAll((buttons) =>
        Object.fromEntries(buttons.map((btn) => [btn.dataset.key, btn.getBoundingClientRect().toJSON()])),
      )
    for (const key of Object.values(keys))
      assert.ok(
        key.width >= 44 && key.height >= 44 && key.left >= 0 && key.right <= width && key.bottom <= height,
      )
    assert.equal(keys.ArrowUp.x, keys.ArrowDown.x)
    assert.ok(keys.ArrowUp.bottom < keys.ArrowDown.top)
    for (const [key, label] of [
      ['ArrowLeft', '抬头'],
      ['ArrowRight', '压头'],
    ]) {
      const button = mobile.getByRole('button', { name: label, exact: true })
      assert.equal(await button.getAttribute('data-key'), key)
      assert.equal(await button.innerText(), '')
      assert.equal(await button.locator('svg use[href="#dirt-bike"]').count(), 1)
      assert.ok(
        keys[key].width >= 70 && keys[key].height >= keys.ArrowDown.bottom - keys.ArrowUp.top,
        JSON.stringify(keys[key]),
      )
    }
    assert.ok(keys.ArrowLeft.right + 5 <= keys.ArrowRight.left)
    assert.ok(keys.KeyS.height >= 88 && keys.KeyS.width >= 76 && keys.KeyS.left > keys.ArrowRight.right)
    assert.equal(await mobile.locator('.drive button').innerText(), '')
    assert.equal(await mobile.locator('.drive button svg').count(), 1)
    await capture(mobile, 'layout-' + width)
  }
  await mobile.tap('#start')
  const session = await mobile.context().newCDPSession(mobile)
  const points = await mobile.locator('[data-key]').evaluateAll((buttons) =>
    Object.fromEntries(
      buttons.map((btn) => {
        const { x, y, width, height } = btn.getBoundingClientRect()
        return [btn.dataset.key, { x: x + width / 2, y: y + height / 2 }]
      }),
    ),
  )
  const touch = (type, ...ids) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: ids.map((key, id) => ({ ...points[key], id })),
    })
  await mobile.waitForFunction(() => Number(document.querySelector('#speed').innerText) > 40)
  await touch('touchStart', 'KeyS')
  await touch('touchStart', 'KeyS', 'ArrowLeft')
  await mobile.waitForFunction(() => parseFloat(document.querySelector('#heat').style.width) > 3)
  assert.equal(await mobile.locator('.held').count(), 2)
  await capture(mobile, 'touch')
  points.gap = { x: (points.ArrowLeft.x + points.ArrowRight.x) / 2, y: points.ArrowLeft.y }
  await touch('touchMove', 'KeyS', 'gap')
  await mobile.waitForSelector('[data-key=ArrowLeft].held', { state: 'detached', timeout: 2000 })
  assert.equal(await mobile.locator('[data-key=KeyS].held').count(), 1)
  await touch('touchMove', 'KeyS', 'ArrowRight')
  await mobile.waitForSelector('[data-key=ArrowRight].held', { timeout: 2000 })
  await touch('touchEnd')
  await mobile.waitForFunction(
    () => !document.querySelector('.held') && parseFloat(document.querySelector('#heat').style.width) === 0,
  )
  await mobile.close()

  const offline = await open(
    { hasTouch: true, isMobile: true, viewport: mobileSize },
    new URL('../dist/moto-rush.html', import.meta.url).href,
    async (p) => {
      await p.addInitScript(() => {
        let tick = 0
        window.requestAnimationFrame = (callback) =>
          setTimeout(() => {
            tick = Math.max(tick + 100, performance.now())
            callback(tick)
          }, 1)
      })
    },
  )
  await offline.click('#start')
  await offline.keyboard.down('s')
  await offline.waitForFunction(() => !document.querySelector('#wallAlert').hidden, undefined, {
    timeout: 20000,
  })
  await capture(offline, 'wall')
  await offline.waitForFunction(() => document.querySelector('#riderTag').textContent === '撞墙')
  await offline.waitForFunction(() => Number(document.querySelector('#speed').innerText) > 20)
  await offline.waitForSelector('#result', { timeout: 110000 })
  assert.match(await offline.innerText('#result'), /新纪录/)
  assert.match(await offline.innerText('#result'), /绊倒对手 \d+ 次/)
  await offline.click('#continue')
  await offline.waitForSelector('#cue', { timeout: 2500 })
  assert.equal(await offline.isVisible('#result'), false)
  await offline.close()

  const fallback = await browser.newPage()
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
  })
  await fallback.goto(url)
  await fallback.waitForSelector('#screen[data-renderer=canvas2d]')
  await fallback.click('#start')
  await fallback.waitForFunction(() => Number(document.querySelector('#speed').innerText) > 10)
  assert.deepEqual(errors, [])
  console.log(
    'Browser checks passed: WebGL 3D, automatic drive, boost, multi-touch, six phone layouts, offline finish and Canvas fallback',
  )
} finally {
  await browser.close()
}
