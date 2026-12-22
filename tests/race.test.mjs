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
  assert.equal(b.event, '碰撞')
})
test('two laps are winnable against moving rivals with timed controls', () => {
  const race = new Race(),
    b = race.player
  while (!b.time && race.elapsed < 110) {
    const log = items.some((i) => i.kind === 'log' && i.lane === b.lane && b.x < i.x && b.x + 68 > i.x)
    race.tick({ ...gas, turbo: race.elapsed % 5 < 2.1, lean: b.airborne && b.pitch > 0.05 ? -1 : log ? 1 : 0 })
  }
  assert.ok(b.time > 0 && b.x >= LINE + FINISH)
  assert.ok(race.bikes.every((r) => r.x > 9000))
  assert.equal(race.rank, 1)
  const finish = b.time
  for (let i = 0; i < 10 / STEP; i++) race.tick(neutral())
  assert.equal(b.time, finish)
  assert.equal(race.rank, 1)
})
