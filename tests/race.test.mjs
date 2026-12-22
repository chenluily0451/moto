import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, STEP, LINE, FINISH, neutral, items } from '../src/race.ts'

const gas = { ...neutral(), gas: true }
function setup() {
  const race = new Race()
  race.bikes.splice(1)
  return race
}

test('holding the front up over the first climb builds speed and height', () => {
  function jump(lean) {
    const race = setup(),
      b = race.player
    b.x = 257
    b.speed = 225
    for (let i = 0; i < 120 && !b.airborne; i++) race.tick({ ...gas, lean })
    assert.ok(b.airborne)
    return b
  }
  const standard = jump(0),
    raised = jump(1)
  assert.ok(raised.speed > standard.speed && raised.vy > standard.vy)
})
test('landing pitch determines boost, loss, or crash', () => {
  function land(pitch) {
    const race = setup(),
      b = race.player
    Object.assign(b, { x: 600, y: 0.1, vy: -60, speed: 230, airborne: true, pitch, adjusted: true })
    race.tick(gas)
    return b
  }
  assert.ok(land(0).speed > 230)
  assert.ok(land(0.6).speed < 230)
  assert.ok(land(-1).stun)
})
test('a wheelie clears a barrier and a flat front wheel trips', () => {
  function cross(lean) {
    const race = setup(),
      b = race.player
    b.x = 600
    b.speed = 200
    b.target = b.lane = 3
    for (let i = 0; i < 38; i++) race.tick({ ...gas, lean })
    return b
  }
  assert.ok(cross(0).stun)
  assert.equal(cross(1).event, '越障')
})
test('overheating cuts power and a blue strip resets heat', () => {
  const race = setup(),
    b = race.player
  b.heat = 99.99
  b.speed = 220
  race.tick({ ...gas, turbo: true })
  assert.ok(b.hot && !b.turbo && b.speed < 220)
  b.x = 633
  race.tick(gas)
  assert.equal(b.heat, 0)
  assert.equal(b.hot, 0)
})
test('lane changes, bounds and rear-end collision', () => {
  const race = new Race(),
    b = race.player
  for (let i = 0; i < 50; i++) race.tick({ ...gas, shift: 1 })
  assert.equal(b.lane, 3)
  const rival = race.bikes[3]
  rival.x = b.x + 32
  rival.speed = 10
  rival.lane = rival.target = b.lane
  race.tick(gas)
  assert.equal(b.event, '被绊倒')
  assert.ok(b.stun)
  assert.equal(rival.trips, 1)
  assert.equal(rival.stun, 0)
})
test('cutting in with the rear wheel trips a rival once, then they recover', () => {
  const race = new Race()
  const b = race.player,
    rival = race.bikes[1]
  race.bikes.length = 2
  Object.assign(b, { x: 145, speed: 215, lane: 1, target: 1 })
  Object.assign(rival, { x: 110, speed: 190, lane: 2, target: 2 })
  race.tick({ ...gas, shift: 1 })
  assert.equal(rival.stun, 0)
  for (let i = 0; i < 20; i++) race.tick(gas)
  assert.ok(rival.stun)
  assert.equal(b.trips, 1)
  assert.equal(b.event, '绊倒对手')
  assert.ok(b.speed > 215)
  for (let i = 0; i < 150; i++) race.tick(gas)
  assert.equal(rival.stun, 0)
  assert.ok(rival.speed > 0)
  assert.equal(b.trips, 1)
})

test('airborne or raised front wheels and other lanes are safe', () => {
  for (const overrides of [{ lane: 1, target: 1 }, { pitch: 0.85 }, { airborne: true, y: 40 }, { shield: 1 }]) {
    const race = new Race()
    race.bikes.length = 2
    Object.assign(race.player, { x: 150, speed: 160, lane: 2, target: 2 })
    Object.assign(race.bikes[1], { x: 117, speed: 210, lane: 2, target: 2, ...overrides })
    race.tick(gas)
    assert.equal(race.bikes[1].stun, 0)
    assert.equal(race.player.trips, 0)
  }
})

test('a wall stops even a wheelie, then moves the rider to safety', () => {
  const wall = items.find((i) => i.kind === 'wall')
  const r = setup(),
    b = r.player
  Object.assign(b, { x: wall.x - 40, lane: wall.lane, target: wall.lane, pitch: 0.6, speed: 200 })
  for (let i = 0; i < 16; i++) r.tick({ ...gas, lean: 1 })
  assert.equal(b.event, '撞墙')
  assert.ok(b.stun && b.speed === 0 && b.x < wall.x)
  for (let i = 0; i < 260; i++) r.tick(gas)
  assert.notEqual(b.lane, wall.lane)
  assert.ok(b.x > wall.x + wall.size)
})

test('a lane tap in midair takes effect on landing and avoids the wall', () => {
  const wall = items.find((i) => i.kind === 'wall')
  const r = setup(),
    b = r.player
  Object.assign(b, {
    x: wall.x - 135,
    lane: wall.lane,
    target: wall.lane,
    speed: 220,
    y: 12,
    airborne: true,
    vy: -60,
  })
  r.tick({ ...gas, shift: -1 })
  assert.equal(b.lane, wall.lane)
  for (let i = 0; i < 105; i++) r.tick(gas)
  assert.equal(b.lane, wall.lane - 1)
  assert.ok(b.x > wall.x + wall.size && !b.stun)
})

test('two laps are winnable against moving rivals with timed controls', () => {
  const race = new Race(),
    b = race.player
  while (!b.time && race.elapsed < 110) {
    const log = items.some((i) => i.kind === 'log' && i.lane === b.lane && b.x < i.x && b.x + 68 > i.x)
    const wall = items.some((i) => i.kind === 'wall' && i.lane === b.target && i.x > b.x && i.x < b.x + 130)
    race.tick({
      ...gas,
      turbo: race.elapsed % 5 < 2,
      shift: wall ? (b.target < 2 ? 1 : -1) : 0,
      lean: b.airborne && b.pitch > 0.05 ? -1 : log ? 1 : 0,
    })
  }
  assert.ok(b.time > 0 && b.x >= LINE + FINISH)
  assert.ok(race.bikes.every((r) => r.x > 9000))
  assert.equal(race.rank, 1)
  const finish = b.time
  for (let i = 0; i < 10 / STEP; i++) race.tick(neutral())
  assert.equal(b.time, finish)
  assert.equal(race.rank, 1)
})
