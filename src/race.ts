// World units are track pixels and seconds. Positive pitch and height point up.
export const STEP = 1 / 120
export const RECOVERY = 1.1
export type Impact = {
  kind: 'front' | 'back' | 'wall' | 'trip'
  x: number
  height: number
  lane: number
  speed: number
  pitch: number
  vy: number
}
export const LAP = 7200,
  FINISH = LAP * 2,
  LINE = 126
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
export type Controls = { gas: boolean; turbo: boolean; lean: number; shift: number }
export const neutral = (): Controls => ({ gas: false, turbo: false, lean: 0, shift: 0 })
type Item = { x: number; lane: number; kind: 'mud' | 'cool' | 'log' | 'wall'; size: number }
export const items: Item[] = []
export const hills: { x: number; up: number; top: number; down: number; h: number }[] = []
for (const base of [0, LAP]) {
  // [run-up start, horizontal climb, crest, descent, rise]
  for (const [x, up, top, down, h] of [
    [294, 104, 32, 105, 51],
    [825, 70, 20, 85, 32],
    [1075, 80, 15, 85, 36],
    [1530, 125, 32, 124, 68],
    [1812, 75, 28, 150, 44],
    [2370, 62, 12, 60, 24],
    [2530, 62, 12, 60, 24],
    [2690, 62, 12, 60, 24],
    [3150, 134, 50, 145, 76],
    [3500, 65, 22, 118, 33],
    [3950, 70, 14, 72, 32],
    [4170, 85, 26, 110, 46],
    [4700, 110, 28, 110, 60],
    [4980, 96, 20, 170, 49],
    [5600, 84, 10, 80, 41],
    [5810, 84, 10, 80, 41],
    [6020, 110, 26, 117, 54],
    [6630, 138, 27, 154, 78],
  ])
    hills.push({ x: x + base, up, top, down, h })
  for (const p of [640, 1320, 2080, 2920, 3770, 4440, 5320, 6420, 7000]) {
    const lane = (Math.floor(p / 104) + base / LAP) % 4
    items.push(
      { x: p + base, lane, kind: 'cool', size: 80 },
      { x: p + base + 14, lane: (lane + 2) % 4, kind: 'mud', size: 68 },
      { x: p + base + 24, lane: (lane + 1) % 4, kind: 'log', size: 22 },
    )
  }
  for (const [x, lane] of [
    [2230, 2],
    [4610, 0],
    [5495, 3],
    [7135, 1],
  ]) {
    items.push({ x: base + x, lane: (lane + base / LAP) % 4, kind: 'wall', size: 34 })
  }
}
items.sort((a, b) => a.x - b.x)
export function ground(x: number) {
  for (const h of hills) {
    const d = x - h.x
    if (d < 0) break
    if (d < h.up) return (h.h * d) / h.up
    if (d < h.up + h.top) return h.h
    if (d < h.up + h.top + h.down) return h.h * (1 - (d - h.up - h.top) / h.down)
  }
  return 0
}
export const slope = (x: number) => Math.atan2(ground(x + 12) - ground(x - 12), 24)
export class Bike {
  x: number
  speed = 0
  lane: number
  target: number
  y = 0
  vy = 0
  pitch = 0
  airborne = false
  heat = 0
  hot = 0
  stun = 0
  impact?: Impact
  shield = 0
  surge = 0
  turbo = false
  event = ''
  flash = 0
  time = 0
  lastItem = -1
  wheelie = 0
  pendingShift = 0
  bump = 0
  trips = 0
  adjusted = false
  id: number
  constructor(id: number) {
    this.id = id
    this.lane = this.target = [2, 0, 1, 3][id]
    this.x = (2 - this.lane) * 47
  }
  say(s: string) {
    this.event = s
    this.flash = 0.75
  }
  crash(kind: Impact['kind'] = 'front') {
    if (this.shield > 0 || this.time) return
    this.impact = {
      kind,
      x: this.x,
      height: chassis(this).height + 10,
      lane: this.lane,
      speed: this.speed,
      pitch: this.pitch,
      vy: this.vy,
    }
    this.speed *= 0.28
    this.stun = RECOVERY
    this.shield = 2.4
    this.surge = 0
    this.wheelie = 0
    this.pendingShift = this.bump = 0
    this.turbo = false
    this.say(kind === 'trip' ? '被绊倒' : kind === 'wall' ? '撞墙' : '摔车')
  }
}

// Each rival can see only nearby terrain, hazards and riders. Vary risk and timing.
function drive(b: Bike, pack: Bike[], t: number): Controls {
  const c = neutral()
  c.gas = true
  const wave = Math.sin(t * (2.1 + b.id * 0.1) + b.id * 2.6)
  const lead = b.x - pack[0].x
  // A rider with room to spare saves the engine for the final straight.
  const pace = clamp(lead / 360, 0, 1)
  const cruising = lead > 410 - b.id * 80 && b.x < LINE + FINISH - 650
  if (cruising) c.gas = b.speed < 215 - b.id * 20
  c.turbo = !cruising && b.heat < 88 - b.id * 4 && wave > -0.3 + b.id * 0.31 + pace * 0.85
  if (b.airborne) {
    const dt = 0.13
    const angle = slope(b.x + b.speed * dt)
    const target = b.y + dt * b.vy < ground(b.x + b.speed * dt) + 24 ? angle : 0.18
    if (!cruising && Math.sin(b.x * 0.0019 + b.id) > -0.78 + b.id * 0.18)
      c.lean = clamp((target - b.pitch + wave * (0.12 + 0.07 * b.id)) * 3.6, -1, 1)
  } else {
    const hazard = items.find(
      (a) => a.x > b.x + 12 && a.x < b.x + 150 && a.lane === b.target && a.kind !== 'cool',
    )
    if (hazard?.kind === 'log' && hazard.x < b.x + 76) c.lean = 1
    if (slope(b.x + 20) > 0.22 && slope(b.x) < 0.12) c.lean = 0.65
    const blocked = pack.some(
      (a) => a !== b && a.x > b.x && a.x < b.x + 86 && a.target === b.target && a.speed < b.speed + 5,
    )
    if (b.lane === b.target && (hazard?.kind === 'mud' || hazard?.kind === 'wall' || blocked)) {
      for (const d of [wave > 0 ? 1 : -1, wave > 0 ? -1 : 1]) {
        const lane = b.lane + d
        if (lane < 0 || lane > 3 || pack.some((a) => a.target === lane && Math.abs(a.x - b.x) < 70)) continue
        if (!items.some((a) => a.lane === lane && a.x > b.x - 20 && a.x < b.x + 155 && a.kind !== 'cool')) {
          c.shift = d
          break
        }
      }
    }
  }
  return c
}

function move(b: Bike, c: Controls) {
  const dt = STEP
  for (const k of ['stun', 'shield', 'surge', 'flash', 'hot'] as const) b[k] = Math.max(0, b[k] - dt)
  if (!b.stun) b.impact = undefined
  if (b.stun > 0 || b.time) c = neutral()
  if (c.shift) b.pendingShift = Math.sign(c.shift)
  if (b.pendingShift && !b.airborne && Math.abs(b.target - b.lane) < 0.35) {
    b.target = clamp(b.target + b.pendingShift, 0, 3)
    b.pendingShift = 0
  }
  b.lane += clamp(b.target - b.lane, -dt * 5, dt * 5)
  b.turbo = c.turbo && !b.hot
  b.heat = clamp(b.heat + dt * (b.turbo ? 18 : b.hot ? -70 : -14), 0, 100)
  if (b.heat >= 100) {
    b.hot = 1.5
    b.turbo = false
    b.say('过热')
  }
  const powered = (c.gas || b.turbo) && !b.hot
  const limit = b.surge > 0 ? 365 : b.turbo ? 315 : 225
  if (!b.airborne) {
    const acceleration = b.turbo ? 184 : 125
    const drag = powered ? 85 : b.hot || b.stun ? 300 : 100
    b.speed += clamp((powered ? limit : 0) - b.speed, -dt * drag, dt * acceleration)
  }
  const old = b.x,
    prev = ground(old),
    grade = slope(old)
  b.x += b.speed * dt
  const floor = ground(b.x)
  if (!b.airborne) {
    b.y = floor
    const lift = clamp(b.speed / 80, 0, 1) * Math.max(0, c.lean)
    b.wheelie = lift > 0.9 ? b.wheelie + dt : 0
    const target = grade + lift * (0.69 + Math.max(0, b.wheelie - 0.85) * 1.2)
    b.pitch += clamp(target - b.pitch, -dt * 3.9, dt * 3.9)
    if (b.pitch > 1.39) b.crash('back')
    if (floor > prev) {
      // Pre-load a climb with a wheelie to carry speed over its lip.
      const mismatch = grade - b.pitch
      b.speed = Math.max(0, b.speed - (floor - prev) * (mismatch > 0.09 ? 1.45 : 0.12))
      if (lift > 0.3 && b.pitch > grade + 0.1) b.speed = Math.min(365, b.speed + (floor - prev) * 0.54)
    }
    const rise = (prev - ground(old - 12)) / 12
    if (rise > 0.27 && floor > 0 && ground(b.x + 1) === floor && b.speed > 91 && !b.stun) {
      b.airborne = true
      b.pitch = Math.max(b.pitch, Math.atan(rise) * 0.86)
      b.vy = clamp(rise * b.speed * 0.95 + clamp(b.pitch - grade, 0, 0.7) * 47, 0, 210)
      b.adjusted = false
      b.wheelie = 0
    }
  } else {
    b.vy -= (510 - c.lean * 92) * dt
    b.y += b.vy * dt
    b.pitch = clamp(b.pitch + dt * (c.lean * 2.6 - 0.16), -1.55, 1.65)
    if (Math.abs(c.lean) > 0.1) b.adjusted = true
    if (b.y <= floor) {
      b.airborne = false
      b.y = floor
      const err = Math.abs(b.pitch - slope(b.x))
      if (err > 0.88) b.crash(b.pitch > slope(b.x) ? 'back' : 'front')
      else if (err < 0.2 && b.adjusted && !b.stun) {
        b.speed = Math.min(365, b.speed + 46)
        b.surge = 0.58
        b.say('完美落地')
      } else if (err > 0.24) {
        b.speed *= 1 - 0.41 * err
        b.say('落地减速')
      }
      b.vy = 0
      b.pitch = slope(b.x)
    }
  }
  b.bump = Math.max(0, b.bump - dt)
  for (const a of items) {
    if (a.x > b.x + 24) break
    if (a.lane !== Math.round(b.lane) || b.x > a.x + a.size || b.stun) continue
    if (a.kind === 'wall') {
      // A hard barrier stops the bike. Recover on the adjacent lane, even during respawn protection.
      b.crash('wall')
      b.speed = 0
      b.x = a.x - 24
      b.airborne = false
      b.y = ground(b.x)
      b.vy = 0
      b.target = a.lane + (a.lane < 2 ? 1 : -1)
      continue
    }
    if (b.x < a.x - 12 || b.x > a.x + a.size - 12 || b.y > floor + 5) continue
    if (a.kind === 'mud') {
      b.speed = Math.max(0, b.speed - 440 * dt)
      b.say('泥地')
    } else if (a.x !== b.lastItem) {
      b.lastItem = a.x
      if (a.kind === 'cool') {
        b.heat = b.hot = 0
        b.say('冷却')
      } else if (b.pitch < 0.29) b.crash()
      else {
        b.speed = Math.min(365, b.speed + 22)
        b.bump = 0.24
        b.say('越障')
      }
    }
  }
}

// Share the axle geometry with the sprite renderer. A raised front wheel can miss the tire ahead.
export function chassis(b: Bike) {
  const rise = 16 * Math.sin(b.pitch)
  const span = 16 * Math.cos(b.pitch)
  const lift = b.airborne ? 0 : Math.max(0, ground(b.x - span) + rise - b.y, ground(b.x + span) - rise - b.y)
  return { span, rise, height: b.y + lift + 12 * Math.sin((Math.PI * b.bump) / 0.24) }
}

function wheelContact(trailer: Bike, leader: Bike) {
  const gap = leader.x - trailer.x
  if (gap < 12 || gap > 52 || trailer.speed < 40 || Math.abs(trailer.lane - leader.lane) > 0.5) return
  const front = chassis(trailer),
    rear = chassis(leader)
  const dx = gap - front.span - rear.span
  const dy = front.height + front.rise - (rear.height - rear.rise)
  if (dx * dx + dy * dy >= 20 * 20) return
  trailer.crash('trip')
  leader.trips++
  leader.say('绊倒对手')
}
export class Race {
  bikes = [0, 1, 2, 3].map((id) => new Bike(id))
  get player() {
    return this.bikes[0]
  }
  elapsed = 0
  get rank() {
    const p = this.player
    return 1 + this.bikes.slice(1).filter((b) => (p.time ? b.time > 0 && b.time < p.time : b.x > p.x)).length
  }
  tick(input: Controls) {
    this.elapsed += STEP
    const inputs = this.bikes.map((b, i) => (i ? drive(b, this.bikes, this.elapsed) : input))
    for (const b of this.bikes) {
      move(b, inputs[b.id])
      if (!b.time && b.x >= LINE + FINISH) b.time = this.elapsed
    }
    for (const a of this.bikes)
      for (const b of this.bikes) {
        if (a === b || a.time || b.time || a.shield || b.shield || a.stun || b.stun) continue
        wheelContact(a, b)
      }
  }
}
