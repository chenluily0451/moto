import * as T from 'three'
import type { fallPose } from './fall'
import { ground, Race } from './race'
import { laneZ } from './course'
import { surface } from './pixels'

// A small fixed pool of world-space particles; takeoff leaves the plume on the track.
export function particles(scene: T.Scene) {
  const ctx = surface(32, 32)
  const fill = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  fill.addColorStop(0, 'rgba(255,255,255,.65)')
  fill.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, 32, 32)
  const geo = new T.PlaneGeometry()
  const mat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(ctx.canvas),
    transparent: true,
    depthWrite: false,
  })
  const dust = new T.InstancedMesh(geo, mat, 160)
  dust.frustumCulled = false
  scene.add(dust)
  const p = new T.Object3D(),
    color = new T.Color()
  const pool = Array.from({ length: 160 }, () => ({ x: 0, y: 0, z: 0, life: 0, vx: 0, vy: 0, spark: false }))
  let next = 0,
    last = 0,
    previous: Race | undefined
  return (race: Race, falls: ReturnType<typeof fallPose>[]) => {
    if (previous !== race) {
      previous = race
      last = 0
      pool.forEach((q) => (q.life = 0))
    }
    const dt = race.elapsed - last
    for (const b of race.bikes) {
      if (Math.abs(b.x - race.player.x) > 750) continue
      const fall = falls[b.id]
      const spark = fall && fall.t < 0.095 && b.impact?.kind !== 'back'
      if (fall ? !spark && (fall.t < 0.31 || fall.t > 0.65) : b.speed < 70 || b.airborne || b.bump) continue
      const amount = Math.floor(race.elapsed * 55) - Math.floor(last * 55)
      for (let j = 0; j < amount; j++) {
        const q = pool[next++ % pool.length]
        q.x = fall
          ? spark
            ? fall.x + 15
            : j % 2 || fall.ry > ground(fall.rx) + 11
              ? fall.x
              : fall.rx
          : b.x - 18
        q.y = spark ? fall.height : ground(q.x) + 2
        q.z = laneZ(fall?.lane ?? b.lane) + Math.random() * 6 + (fall ? 18 : 0)
        q.vx = Math.random() * (spark ? 145 : 29) - 33
        q.vy = Math.random() * (spark ? 140 : 32)
        q.life = 1
        q.spark = !!spark
      }
    }
    last = race.elapsed
    let count = 0
    for (const q of pool) {
      q.life -= dt * (q.spark ? 3.1 : 3.9)
      if (q.life <= 0) continue
      q.x += q.vx * dt
      q.y += q.vy * dt
      if (q.spark) q.vy -= 520 * dt
      p.position.set(q.x, q.y, q.z)
      const size = q.spark ? 4 : 8 + 17 * (1 - q.life)
      p.scale.set(size, size, 1)
      p.updateMatrix()
      color.set(q.spark ? 0xffda52 : 0xffce94).multiplyScalar(q.life + 0.22)
      dust.setMatrixAt(count, p.matrix)
      dust.setColorAt(count++, color)
    }
    dust.count = count
    dust.instanceMatrix.needsUpdate = true
    if (dust.instanceColor) dust.instanceColor.needsUpdate = true
  }
}
