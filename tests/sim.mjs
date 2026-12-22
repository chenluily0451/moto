import { Race, items, neutral } from '../src/race.ts'
for (const type of ['gas', 'turbo', 'manage']) {
  const r = new Race(),
    p = r.player
  let jumps = 0,
    falls = 0
  while (!p.time && r.elapsed < 120) {
    const air = p.airborne,
      stun = p.stun
    r.tick({ ...neutral(), gas: true, turbo: type === 'turbo' || (type === 'manage' && r.elapsed % 6 < 2.5) })
    if (!air && p.airborne) jumps++
    if (!stun && p.stun) falls++
  }
  console.log(
    type,
    r.bikes.map((b) => [b.time.toFixed(1), b.x | 0]),
    jumps,
    falls,
  )
}
const r = new Race(),
  p = r.player
let jumps = 0,
  crashes = 0,
  perfect = 0
while (!p.time && r.elapsed < 125) {
  const air = p.airborne,
    stun = p.stun
  r.tick({ ...neutral(), gas: true, turbo: r.elapsed % 5 < 2.1, lean: air && p.pitch > 0.05 ? -1 : 0 })
  if (!air && p.airborne) jumps++
  if (air && !p.airborne && p.surge) perfect++
  if (!stun && p.stun) crashes++
}
console.log(
  'active',
  r.bikes.map((b) => [b.time.toFixed(1), b.x | 0]),
  jumps,
  crashes,
  perfect,
)
const s = new Race(),
  me = s.player
let events = []
while (!me.time && s.elapsed < 110) {
  const air = me.airborne,
    stun = me.stun
  const log = items.some((i) => i.kind === 'log' && i.lane === me.lane && me.x < i.x && me.x + 68 > i.x)
  s.tick({
    ...neutral(),
    gas: true,
    turbo: s.elapsed % 5 < 2.1,
    lean: air && me.pitch > 0.05 ? -1 : log ? 1 : 0,
  })
  if (!stun && me.stun) events.push(me.x | 0)
}
console.log(
  'active+logs',
  s.bikes.map((b) => [b.time.toFixed(1), b.x | 0]),
  events,
)
