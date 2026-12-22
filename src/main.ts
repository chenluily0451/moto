import { Race, STEP, LINE, LAP, neutral } from './race.ts'
import { View } from './art'
import { RaceView } from './scene'

const el = (id: string) => document.getElementById(id)!
const canvas = el('screen') as HTMLCanvasElement
const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
const view = gl ? new RaceView(canvas, gl) : new View(canvas)
if (!gl) canvas.dataset.renderer = 'canvas2d'
let race = new Race()
type Phase = 'menu' | 'count' | 'run' | 'paused' | 'help' | 'result'
let phase: Phase = 'menu',
  previous: Phase = 'menu',
  resume: Phase = 'run'
new ResizeObserver(() => {
  view.resize()
  view.draw(race, race.elapsed, phase === 'menu')
}).observe(el('screen'))
let countdown = 0,
  best = 0,
  sound = true
try {
  best = Number(localStorage.getItem('coast-best')) || 0
  sound = localStorage.getItem('sound') !== 'off'
} catch {}
function format(t: number) {
  const pad = (n: number) => ('0' + Math.floor(n)).slice(-2)
  return pad(t / 60) + ':' + pad(t % 60) + '.' + pad((t * 100) % 100)
}
let ac: AudioContext | undefined, osc: OscillatorNode, gain: GainNode
function unlock() {
  if (!sound || !window.AudioContext) return
  if (!ac) {
    ac = new AudioContext()
    osc = ac.createOscillator()
    osc.type = 'triangle'
    gain = ac.createGain()
    gain.gain.value = 0
    osc.connect(gain).connect(ac.destination)
    osc.start()
  }
  if (ac.state === 'suspended') void ac.resume()
}
function beep(f: number, d = 0.12) {
  if (!sound || !ac) return
  const o = ac.createOscillator(),
    g = ac.createGain()
  o.frequency.value = f
  o.type = 'square'
  o.connect(g).connect(ac.destination)
  g.gain.setValueAtTime(0.041, ac.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d)
  o.start()
  o.stop(ac.currentTime + d)
}
function crashSound(speed: number) {
  if (!ac || !sound) return
  const noise = ac.createBuffer(1, Math.round(ac.sampleRate * 0.52), ac.sampleRate)
  const data = noise.getChannelData(0)
  const strength = Math.min(1, 0.35 + speed / 380)
  for (let i = 0; i < data.length; i++) {
    const t = i / ac.sampleRate
    // Short impact, then a quieter scrape as the chassis touches down.
    const envelope = Math.exp(-35 * t) + (t > 0.3 ? 0.28 * Math.exp(-14 * (t - 0.3)) : 0)
    data[i] = strength * envelope * ((Math.random() - 0.5) * 0.46 + 0.1 * Math.sin(t * 440))
  }
  const source = ac.createBufferSource()
  const filter = ac.createBiquadFilter()
  filter.frequency.value = 1800
  source.buffer = noise
  source.connect(filter).connect(ac.destination)
  source.start()
}
function engine() {
  if (!ac) return
  const b = race.player
  osc.frequency.setTargetAtTime(
    48 + b.speed * 0.43 + Math.sin(race.elapsed * 73) * 4 + (b.turbo ? 15 : 0),
    ac.currentTime,
    0.03,
  )
  gain.gain.setTargetAtTime(sound && phase === 'run' && !b.stun && !b.hot ? 0.06 : 0, ac.currentTime, 0.04)
}
const keys = new Set<string>()
const touches = new Map<number, string>()
const down = (key: string) => keys.has(key) || [...touches.values()].includes(key)
let shift = 0,
  repeat = 0
function steer(key: string) {
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    shift = key === 'ArrowUp' ? -1 : 1
    repeat = 0.31
  }
}
function clear() {
  shift = repeat = 0
  keys.clear()
  touches.clear()
  document.querySelectorAll('.held').forEach((btn) => btn.classList.remove('held'))
}
function input() {
  const c = neutral()
  c.gas = true
  c.turbo = down('KeyS')
  c.lean = Number(down('ArrowLeft')) - Number(down('ArrowRight'))
  repeat -= STEP
  if (repeat <= 0) {
    if (down('ArrowUp')) steer('ArrowUp')
    else if (down('ArrowDown')) steer('ArrowDown')
  }
  c.shift = shift
  shift = 0
  return c
}
function change(next: Phase) {
  phase = next
  const menu = phase === 'menu' || (phase === 'help' && previous === 'menu')
  const popup = ['paused', 'result', 'help'].includes(phase)
  document.body.classList.toggle('playing', !menu)
  el('menu').hidden = phase !== 'menu'
  el('cover').hidden = !popup
  el('tips').hidden = phase !== 'help'
  el('result').hidden = phase !== 'result'
  el('back').hidden = phase === 'help'
  el('pauseBtn').hidden = !['count', 'run'].includes(next)
  el('stats').hidden = el('hud').hidden = menu
  el('record').textContent = best ? format(best) : '--:--.--'
  el('heading').textContent =
    phase === 'paused' ? '比赛暂停' : phase === 'result' ? '完赛 · 第 ' + race.rank + ' 名' : '玩法说明'
  el('continue').textContent = phase === 'paused' ? '继续比赛' : phase === 'result' ? '再跑一次' : '知道了'
  if (phase !== 'run') clear()
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  engine()
}
function start() {
  unlock()
  race = new Race()
  countdown = 3
  change('count')
  beep(490)
}
function pause() {
  if (phase === 'run' || phase === 'count') {
    resume = phase
    change('paused')
  } else if (phase === 'paused') change(resume)
  else if (phase === 'help') change(previous)
}
function accept() {
  if (phase === 'result' || phase === 'menu') start()
  else pause()
}
el('start').onclick = start
el('continue').onclick = accept
el('back').onclick = () => {
  race = new Race()
  change('menu')
}
el('pauseBtn').onclick = pause
el('helpBtn').onclick = () => {
  if (phase === 'help') {
    change(previous)
    return
  }
  previous = phase
  change('help')
}
function audioIcon() {
  el('audio')
    .querySelector('use')!
    .setAttribute('href', sound ? '#loud' : '#mute')
  el('audio').setAttribute('aria-pressed', String(sound))
}
el('audio').onclick = () => {
  sound = !sound
  audioIcon()
  unlock()
  beep(660)
  try {
    localStorage.setItem('sound', sound ? 'on' : 'off')
  } catch {}
}
if (!document.fullscreenEnabled) el('fullscreen').hidden = true
el('fullscreen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.code === 'Enter' && e.target instanceof HTMLButtonElement) return
  if (!['KeyS', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'Space'].includes(e.code))
    return
  e.preventDefault()
  if (e.repeat) return
  if (e.code === 'Enter' || e.code === 'Space') {
    accept()
    return
  }
  if (e.code === 'Escape') {
    pause()
    return
  }
  keys.add(e.code)
  steer(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
const buttons = document.querySelectorAll<HTMLButtonElement>('#touch [data-key]')
function touchKey(id: number, key?: string) {
  if (touches.get(id) === key) return
  if (key) {
    touches.set(id, key)
    steer(key)
  } else touches.delete(id)
  for (const button of buttons) button.classList.toggle('held', down(button.dataset.key!))
}
for (const btn of buttons) {
  btn.onpointerdown = (e) => {
    e.preventDefault()
    btn.setPointerCapture(e.pointerId)
    touchKey(e.pointerId, btn.dataset.key)
  }
  btn.onpointermove = (e) => {
    // Keep tracking a captured finger even when it crosses the gap between two buttons.
    if (!btn.hasPointerCapture(e.pointerId)) return
    const next = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>('[data-key]')
    touchKey(e.pointerId, next?.dataset.key)
  }
  btn.onlostpointercapture =
    btn.onpointerup =
    btn.onpointercancel =
      (e) => {
        touchKey(e.pointerId)
      }
  btn.oncontextmenu = (e) => e.preventDefault()
}
window.addEventListener('blur', () => {
  clear()
  if (phase === 'run' || phase === 'count') pause()
})
function tick() {
  if (phase === 'count') {
    const n = Math.ceil(countdown)
    countdown -= STEP
    if (countdown <= 0) {
      change('run')
      beep(980, 0.4)
    } else if (n !== Math.ceil(countdown)) beep(490)
  } else if (phase === 'run') {
    const b = race.player,
      flash = b.flash,
      impact = b.impact
    race.tick(input())
    if (b.impact && b.impact !== impact) crashSound(b.impact.speed)
    else if (b.flash > flash && b.event !== '泥地') beep(b.surge ? 880 : 330)
    if (b.time) {
      const pb = !best || b.time < best
      if (pb) {
        best = b.time
        try {
          localStorage.setItem('coast-best', String(best))
        } catch {}
      }
      el('result').textContent = format(b.time) + (pb ? '  新纪录！' : '')
      const trips = document.createElement('div')
      trips.textContent = '绊倒对手 ' + b.trips + ' 次'
      el('result').append(trips)
      change('result')
      beep(980, 0.6)
    }
  }
}
let last = performance.now(),
  acc = 0
function frame(now: number) {
  acc += Math.max(0, Math.min(0.1, (now - last) / 1000))
  last = now
  while (acc >= STEP) {
    tick()
    acc -= STEP
  }
  view.draw(race, phase === 'menu' ? now / 1000 : race.elapsed, phase === 'menu')
  const p = race.player
  if (!el('hud').hidden) {
    el('speed').textContent = String(Math.round(p.speed * 0.36))
    el('place').textContent = '第 ' + race.rank + ' 名'
    el('lap').textContent = (p.x >= LINE + LAP ? 2 : 1) + ' / 2 圈'
    el('timer').textContent = format(race.elapsed)
    el('heat').style.width = p.heat + '%'
    el('heat').style.background = p.hot || p.heat > 85 ? '#ff4824' : p.heat > 60 ? '#ffca20' : '#36e9ef'
    el('heatLabel').textContent = p.hot ? '过热冷却' : '引擎温度'
  }
  el('cue').hidden = !(phase === 'count' || (phase === 'run' && race.elapsed < 0.52))
  el('cue').textContent = phase === 'count' ? String(Math.ceil(countdown)) : 'GO!'
  engine()
  requestAnimationFrame(frame)
}
audioIcon()
change('menu')
requestAnimationFrame(frame)
