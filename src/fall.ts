import { Bike, RECOVERY, chassis, clamp, ground, slope } from './race.ts'

const mix = (a: number, b: number, t: number) => a + (b - a) * t
function smooth(t: number) {
  const s = clamp(t, 0, 1)
  return s * s * (3 - 2 * s)
}

// Constant friction, followed by rest. All poses depend on simulated time, including after a pause.
function skid(speed: number, seconds: number, t: number) {
  const u = Math.min(t, seconds)
  return speed * u * (1 - u / (2 * seconds))
}

// Support the tilted chassis on the tires, bars or fenders, including across a crest.
function support(x: number, pitch: number, roll: number) {
  const c = Math.cos(pitch),
    s = Math.sin(pitch)
  const up = Math.cos(roll),
    side = Math.sin(roll)
  function point(dx: number, dy: number, width: number) {
    const h = dy * up - width * side
    return ground(x + c * dx - s * h) - s * dx - c * h
  }
  const tire = 2 + 8 * up
  return Math.max(
    point(16, 0, 0) + tire,
    point(-16, 0, 0) + tire,
    point(7, 20, 6.4) + 0.6,
    point(-25, 14, 2.6),
    point(26, 12, 2.6),
    point(0, 0, 3.4),
  )
}

// Free flight under gravity with one damped rebound. Solve for contact against the local surface.
function flight(start: number, floor: number, lift: number, t: number) {
  const g = 575
  const v = Math.sqrt(Math.max(0, lift * lift + 2 * g * (start - floor)))
  const after = t - (lift + v) / g
  if (after < 0) return Math.max(floor, start + lift * t - (g * t * t) / 2)
  return floor + Math.max(0, after * (0.19 * v - (g * after) / 2))
}

export function fallPose(b: Bike) {
  const hit = b.impact
  if (!hit || !b.stun) return
  const t = RECOVERY - b.stun
  const wall = hit.kind === 'wall',
    back = hit.kind === 'back'
  const force = clamp((hit.speed + Math.abs(hit.vy) * 0.55) / 320, 0.12, 1)
  const recover = smooth((t - 0.79) / (RECOVERY - 0.79))
  const release = smooth(t / 0.17) * (1 - recover)
  const lane = mix(hit.lane, b.lane, recover)
  const x = mix(hit.x + skid(hit.speed * (wall ? -0.29 : back ? 0.54 : 0.33), 0.42, t), b.x, recover)
  const swing = Math.sin(Math.PI * Math.min(1, t / 0.47))
  const roll = (1.42 + 0.09 * Math.sin(36 * t) * Math.exp(-4 * t)) * smooth((t - 0.06) / 0.4) * (1 - recover)
  const rotation =
    mix(hit.pitch, slope(x), smooth(t / 0.5)) +
    (back ? 0.74 : wall ? -1.08 : -0.86) * swing * (0.5 + 0.5 * force)
  const pitch = mix(rotation, b.pitch, recover)
  const floor = support(x, pitch, roll)
  const height = Math.max(
    floor,
    mix(flight(hit.height, floor, 34 + force * 54, t), chassis(b).height + 10, recover),
  )
  const spin = skid(hit.speed / 10, 0.64, t)
  // The hips leave the seat with their own momentum. A wall deflects the rider back into the lane.
  const hx = hit.x - 7.9 * Math.cos(hit.pitch) - 15.2 * Math.sin(hit.pitch)
  const hy = hit.height - 7.9 * Math.sin(hit.pitch) + 15.2 * Math.cos(hit.pitch)
  const travel = wall
    ? skid(hit.speed * 0.46, 0.12, t) - skid(hit.speed * 0.56, 0.53, Math.max(0, t - 0.07))
    : skid(hit.speed * (back ? 0.09 : 0.78), 0.6, t)
  const mount = smooth((t - 0.74) / 0.29)
  const rx = mix(hx + travel, x - 7.9 * Math.cos(pitch) - 15.2 * Math.sin(pitch), mount)
  const lay = smooth(t / (0.51 - 0.11 * force))
  const angle = mix(mix(hit.pitch, slope(rx) + (back || wall ? 1.55 : -1.55), lay), pitch, recover)
  const ry =
    mix(
      flight(hy, ground(rx) + 6, 48 + force * 53, t),
      height - 7.9 * Math.sin(pitch) + 15.2 * Math.cos(pitch),
      recover,
    ) +
    8 * Math.sin(Math.PI * recover)
  return { x, height, lane, pitch, roll, spin, rx, ry, angle, release, t }
}
