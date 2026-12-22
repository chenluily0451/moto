import test from 'node:test'
import assert from 'node:assert/strict'
import { Bike, Race, RECOVERY, STEP, ground, items, neutral, slope } from '../src/race.ts'
import { fallPose } from '../src/fall.ts'

function crash(kind, speed, pitch = 0, x = 600) {
  const b = new Bike(0)
  Object.assign(b, { speed, pitch, x, y: ground(x) })
  b.crash(kind)
  return b
}
function sample(b, t) {
  b.stun = RECOVERY - t
  return fallPose(b)
}

test('forward falls carry the rider past the bars, with more slide at high speed', () => {
  const fast = crash('front', 310),
    slow = crash('front', 115)
  const landing = sample(fast, 0.63)
  assert.ok(landing.rx > landing.x + 30 && landing.roll > 1.2)
  assert.ok(landing.rx > sample(slow, 0.63).rx)
  assert.deepEqual(fallPose(fast), landing)
  assert.ok(sample(fast, 0.21).pitch < 0)
})
test('backward falls leave the rider behind the motorcycle', () => {
  const b = crash('back', 225, 1.4)
  assert.ok(sample(b, 0.14).pitch > 1.4)
  const down = sample(b, 0.62)
  assert.ok(down.rx < down.x - 25 && down.angle > 1.45)
})
test('wall impact preserves incoming speed before the stop and returns control on time', () => {
  const r = new Race()
  r.bikes.length = 1
  const b = r.player
  const wall = items.find((i) => i.kind === 'wall')
  Object.assign(b, { x: wall.x - 25, speed: 250, lane: wall.lane, target: wall.lane })
  const gas = { ...neutral(), gas: true }
  r.tick(gas)
  assert.equal(b.speed, 0)
  assert.equal(b.impact.kind, 'wall')
  assert.ok(b.impact.speed > 240)
  const hit = b.x
  let steps = 0
  while (b.stun && steps < 150) {
    const f = fallPose(b)
    assert.ok(f.rx < wall.x && f.x < wall.x)
    if (steps === 60) assert.ok(f.x < hit && f.rx < f.x)
    r.tick(gas)
    steps++
  }
  assert.ok(Math.abs(steps * STEP - RECOVERY) <= STEP + 1e-6)
  assert.ok(b.speed > 0 && b.shield > 0 && b.lane !== wall.lane)
  assert.equal(fallPose(b), undefined)
  assert.equal(b.impact, undefined)
})
test('inclines support both wheel hubs and the rider throughout a fall', () => {
  for (const x of [302, 370, 400, 448, 515]) {
    const bike = crash('trip', 245, slope(x), x)
    for (let i = 0; i < 132; i++) {
      const p = sample(bike, i * STEP)
      assert.ok(p.ry >= ground(p.rx))
      for (const delta of [-16, 16]) {
        const hub = p.height + delta * Math.sin(p.pitch)
        assert.ok(hub >= ground(p.x + delta * Math.cos(p.pitch)) + 1.99)
      }
    }
  }
})
test('hard landings retain incoming vertical velocity and nose angle', () => {
  const race = new Race()
  const b = race.player
  Object.assign(b, { airborne: true, vy: -180, pitch: -1.23, speed: 213, y: 0.3, x: 600 })
  race.tick(neutral())
  assert.ok(b.impact.vy < -180 && b.impact.pitch < -1.2)
  assert.equal(b.vy, 0)
  assert.ok(fallPose(b).pitch < -1.2)
})
