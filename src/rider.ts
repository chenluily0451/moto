import * as T from 'three'
import { Parts, alloy, graphite, rubber, gold, white, paint, matte, metal } from './model'
import { Bike, chassis, ground } from './race'
import type { fallPose } from './fall'

const colors = [0xff2415, 0x68ec0b, 0x1173ff, 0xffbb00]
const tau = 2 * Math.PI
function buildWheel() {
  const parts = new Parts()
  parts.add(new T.TorusGeometry(7.9, 1.86, 10, 32), 0x101115, [0, 0, 0])
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    parts.box(0x212127, [9.71 * Math.cos(a), 9.71 * Math.sin(a), 0], [0.75, 1.18, 3.1], matte, a)
    if (i % 2 === 0) parts.rod(alloy, [0, 0, 0.8], [6.6 * Math.cos(a), 6.6 * Math.sin(a), 0], 0.115, metal)
  }
  parts.add(new T.TorusGeometry(6.45, 0.5, 6, 32), alloy, [0, 0, 0], metal)
  parts.add(new T.TorusGeometry(6.7, 0.19, 5, 32), gold, [0, 0, 0.58], paint)
  parts.rod(graphite, [0, 0, -1.5], [0, 0, 1.35], 1.45, metal)
  parts.rod(alloy, [0, 0, 1.35], [0, 0, 1.7], 2.85, metal, 2.85, 18)
  parts.rod(rubber, [0, 0, 1.7], [0, 0, 2], 1.7)
  for (let i = 0; i < 8; i++)
    parts.box(
      graphite,
      [2.25 * Math.cos((i * tau) / 8), 2.25 * Math.sin((i * tau) / 8), 1.76],
      [0.46, 0.46, 0.15],
    )
  return parts.build(new T.Group())
}
const wheel = buildWheel()

function motorcycle(parent: T.Group, color: number) {
  const g = new Parts()
  // Chain, swingarm, shock spring, crankcase and exhaust
  g.rod(graphite, [-16, 0, 2.1], [-2, 2, 2.1], 1, metal, 1.65)
  g.rod(alloy, [-16, 0, 3], [-3, 2, 3], 0.48, metal)
  for (const y of [-1.8, 1.8]) g.rod(rubber, [-16, y, 2.85], [0, y + 1, 2.85], 0.2)
  g.rod(rubber, [-9, 2, 0], [-3, 14, 0], 1.15, metal)
  for (let i = 0; i < 7; i++)
    g.rod(gold, [-8.6 + i * 0.6, 3 + i * 1.2, 0], [-8.34 + i * 0.6, 3.52 + i * 1.2, 0], 1.48, paint)
  g.rod(alloy, [-21, 12, 2.1], [-7, 9, 2.1], 1.22, metal, 1.6)
  g.rod(rubber, [-22, 12.2, 2.1], [-20, 11.8, 2.1], 0.95)
  g.rod(graphite, [0, 0, -2], [0, 0, 2.7], 4.4, metal, 4.4, 20)
  g.rod(alloy, [0, 0, 2.7], [0, 0, 3.2], 3.35, metal, 3.35, 20)
  g.rod(graphite, [0, 0, 3.2], [0, 0, 3.4], 2.4, metal)
  g.box(graphite, [2.7, 5, 0], [6, 8, 5], metal, -0.31)
  for (let i = 0; i < 6; i++) g.box(alloy, [2 + i * 0.27, 3.4 + i * 0.94, 0], [6.6, 0.34, 5.5], metal, -0.31)
  g.rod(alloy, [-9, 11, 2], [-4, -4, 2], 0.68, metal)
  g.rod(alloy, [-4, -4, 2], [5, -4, 2], 0.61, metal)
  g.rod(alloy, [5, -4, 2], [10, 16, 2], 0.78, metal)
  g.rod(0xbd753a, [5, 7, 1], [8.4, 4, 1], 0.77, metal)
  g.rod(0xbd753a, [8.4, 4, 1], [5, 0, 1], 0.75, metal)
  // Molded fenders and fuel tank fairings
  g.panel(
    color,
    [
      [-25, 14],
      [-21, 16],
      [-11, 15],
      [1, 12],
      [4, 9],
      [-10, 10],
      [-17, 13],
    ],
    5,
  )
  g.panel(
    rubber,
    [
      [-15, 15],
      [-5, 14],
      [5, 16],
      [5, 13],
      [-7, 11],
    ],
    5.3,
  )
  g.panel(
    color,
    [
      [-7, 11],
      [3, 16],
      [9, 16],
      [10, 12],
      [6, 6],
      [2, 10],
    ],
    6,
  )
  g.panel(
    white,
    [
      [-18, 13],
      [-7, 12],
      [-4, 7],
      [-10, 8],
    ],
    0.4,
    3.1,
  )
  g.panel(
    color,
    [
      [-14, 12.7],
      [-8, 12],
      [-7, 11],
      [-12, 11.4],
    ],
    0.3,
    3.5,
  )
  g.panel(
    white,
    [
      [2, 13],
      [8, 15],
      [6, 12],
      [2, 11],
    ],
    0.3,
    3.3,
  )
  g.panel(
    color,
    [
      [10, 10],
      [13, 14],
      [22, 14],
      [27, 12],
      [19, 12],
      [12, 9],
    ],
    5,
  )
  for (const z of [-2.45, 2.45]) {
    g.rod(gold, [8, 18, z], [14, 5, z], 0.96, metal)
    g.rod(alloy, [12, 9, z], [16, 0, z], 0.7, metal)
    g.rod(white, [14.1, 5, z], [16, 0, z], 0.96, paint)
    g.rod(graphite, [7.7, 16, z], [9, 20, z], 0.62, metal)
    g.rod(graphite, [9, 20, z], [7, 20, z * 2.6], 0.48)
  }
  g.panel(
    white,
    [
      [9, 19],
      [12, 19],
      [14, 14],
      [11, 13],
    ],
    5.6,
  )
  g.panel(
    color,
    [
      [9, 20],
      [12, 20],
      [13, 18],
      [10, 18],
    ],
    5.9,
  )
  return g.build(parent)
}

function rider(parent: T.Group, color: number) {
  const g = new Parts()
  const legs = []
  for (const side of [-1, 1]) {
    const z = side * 3.6
    g.rod(rubber, [-7, 14, z * 0.63], [0.3, 9, z], 2.8, matte, 2.3)
    g.rod(color, [-7, 14.8, z * 0.85], [0, 10.1, z], 2.45, matte, 1.9)
    g.rod(white, [-6, 14.6, z * 1.5], [-1, 11.4, z * 1.45], 0.48)
    g.ball(graphite, [0.35, 9, z], [2.25, 2.3, 2.15])
    const thigh = g.build(parent)
    thigh.position.set(-7.9, 15.2, 0)
    for (const mesh of thigh.children) mesh.position.set(7.9, -15.2, 0)
    g.rod(rubber, [0.1, 8.8, z], [-4.3, 1, z], 2.1, matte, 1.4)
    g.rod(white, [-1.6, 6, z], [-4.3, 0.6, z], 1.85, paint, 1.46)
    g.rod(graphite, [-2.4, 4.8, z], [-2.8, 4, z], 1.92)
    g.ball(white, [-2.65, 0.25, z], [3.15, 1.38, 1.72], paint)
    g.box(rubber, [-2.85, -0.94, z], [6, 0.68, 3])
    const shin = g.build(thigh)
    shin.position.set(8.25, -6.2, 0)
    for (const mesh of shin.children) mesh.position.set(-0.35, -9, 0)
    legs.push({ thigh, shin, side })
  }
  g.ball(graphite, [-7.8, 15, 0], [4.3, 3.2, 4.5])
  g.build(parent)
  // Torso around the hip pivot, head facing the track.
  g.rod(color, [0, 0, 0], [6.5, 10, 0], 3.4, matte, 4.38)
  g.rod(rubber, [0, 0, 0], [1.3, 2, 0], 3.72)
  g.rod(white, [3, 4.7, 0], [3.9, 6.1, 0], 4.1)
  g.ball(color, [5.7, 9.7, 0], [4.35, 3.4, 5.05], matte, -0.5)
  g.rod(graphite, [6.6, 10, 0], [9.4, 14, 0], 2.4)
  g.ball(color, [10, 16.8, 0], [5.3, 5.25, 4.86], paint)
  g.ball(rubber, [11.6, 16.8, 0], [4.6, 3.19, 4.76], paint)
  g.ball(0x058eb8, [12.8, 17.25, 0], [3.56, 2.0, 4.75], metal)
  g.rod(0x9effff, [12.7, 18.25, 4], [15, 18, 2.9], 0.34, paint)
  g.panel(
    color,
    [
      [8, 15],
      [16.8, 15.6],
      [16.5, 12.75],
      [13, 11.7],
      [9, 12.8],
    ],
    7.8,
  )
  g.panel(
    white,
    [
      [6.2, 18.1],
      [10.4, 19.4],
      [9.6, 17.5],
      [6, 16.5],
    ],
    0.6,
    4.65,
  )
  g.panel(
    color,
    [
      [9, 20.4],
      [14, 20.8],
      [19, 19.6],
      [15, 19],
      [10, 19],
    ],
    8.5,
  )
  g.box(white, [10.5, 21.65, 0], [5.1, 0.6, 2.8], paint)
  const torso = g.build(parent)
  torso.position.set(-7.9, 15.2, 0)
  const arms = []
  for (const side of [-1, 1]) {
    const z = side * 5
    g.ball(white, [0, 0, 0], [0.33, 2.1, 1.95], paint)
    g.rod(color, [0, 0, 0], [1, 0, 0], 1.82, matte, 1.46)
    const upper = g.build(parent)
    // Unit-length segments scale along their local X axis.
    g.ball(rubber, [0, 0, 0], [0.25, 1.65, 1.55])
    g.rod(color, [0, 0, 0], [0.68, 0, 0], 1.53, matte, 1.2)
    g.rod(white, [0.65, 0, 0], [0.91, 0, 0], 1.36, matte, 1.28)
    g.ball(graphite, [1, 0, 0], [0.21, 1.52, 1.4])
    const lower = g.build(parent)
    arms.push({ upper, lower, z })
  }
  return { torso, arms, legs }
}

export function racer(scene: T.Scene, id: number) {
  const root = new T.Group()
  scene.add(root)
  const color = colors[id]
  const wheels = [wheel.clone(), wheel.clone()]
  root.add(...wheels)
  const suspension = new T.Group()
  root.add(suspension)
  motorcycle(suspension, color)
  const body = new T.Group(),
    suit = new T.Group()
  scene.add(body)
  body.add(suit)
  suit.position.set(7.9, -15.2, 0)
  const { torso, arms, legs } = rider(suit, color)
  const hip = new T.Vector3(),
    probe = new T.Vector3()
  const fire = new T.Mesh(new T.ConeGeometry(1.55, 1, 8), new T.MeshBasicMaterial({ color: 0xffa326 }))
  fire.rotation.z = Math.PI / 2
  suspension.add(fire)
  return (bike: Bike, z: number, t: number, visible: boolean, fall: ReturnType<typeof fallPose>) => {
    root.visible = visible && !(bike.shield && !bike.stun && Math.floor(t * 14) % 3 === 0)
    body.visible = root.visible
    if (!root.visible) return
    const free = fall?.release ?? 0
    const age = fall?.t ?? 0
    root.position.set(fall?.x ?? bike.x, fall?.height ?? chassis(bike).height + 10, z)
    root.rotation.set(-(fall?.roll ?? 0), 0, fall?.pitch ?? bike.pitch, 'ZXY')
    const bob = (1 - free) * Math.sin(t * 19 + id) * Math.min(0.5, 0.08 + bike.speed / 750)
    suspension.position.y = bob
    for (let i = 0; i < 2; i++) {
      wheels[i].position.x = i ? 16 : -16
      wheels[i].rotation.z = -(bike.impact?.x ?? bike.x) / 10 - (fall?.spin ?? 0) * (i ? 0.61 : 1)
    }
    // Use the hip as the rider's pivot. The seated pose and the detached body share the same rig.
    hip
      .set(-7.9, 15.2 + bob, 0)
      .applyQuaternion(root.quaternion)
      .add(root.position)
    body.position.set(fall?.rx ?? hip.x, fall?.ry ?? hip.y, z + 16 * free)
    body.rotation.set(0, -1.17 * free * Math.min(1, age * 2.6), fall?.angle ?? bike.pitch, 'ZYX')
    const brace = Math.sin(Math.min(1, age / 0.46) * Math.PI)
    const lean = -0.055 - 0.16 * Math.min(1, bike.speed / 315) - bike.pitch * 0.22 + bob * 0.04
    torso.rotation.z = lean * (1 - free) + (0.47 - 0.48 * brace) * free
    if (fall) body.updateMatrixWorld()
    const support = (part: T.Object3D, x: number, y: number, z: number, radius: number) => {
      probe.set(x, y, z).applyMatrix4(part.matrixWorld)
      return ground(probe.x) + radius - probe.y
    }
    let lift = fall ? support(torso, 10, 16.8, 0, 5.6) : 0
    for (const { thigh, shin, side } of legs) {
      thigh.rotation.z = (-0.73 + side * 0.26 + 0.38 * brace) * free
      shin.rotation.z = (0.94 - 0.48 * brace - side * 0.22) * free
      if (fall) {
        thigh.updateMatrixWorld()
        lift = Math.max(lift, support(shin, -3, 0.3, 3.6 * side, 2.1), support(thigh, 0.35, 9, 3.6 * side, 2.3))
      }
    }
    const shoulder = new T.Vector3(5.7, 9.7, 0).applyQuaternion(torso.quaternion).add(torso.position)
    for (const { upper, lower, z } of arms) {
      const reach = 0.44 - 1.7 * Math.min(1, age * 2.4) + Math.sign(z) * 0.43
      const handX = 7 + free * (shoulder.x + 11 * Math.cos(reach) - 7)
      const handY = 20 + free * (shoulder.y + 11 * Math.sin(reach) - 20)
      const dx = handX - shoulder.x,
        dy = handY - shoulder.y
      const distance = Math.max(0.01, Math.hypot(dx, dy))
      const bend = Math.sqrt(Math.max(0, 6.7 ** 2 - distance ** 2 / 4))
      const ex = shoulder.x + dx * 0.5 + (dy / distance) * bend,
        ey = shoulder.y + dy * 0.5 - (dx / distance) * bend
      upper.position.set(shoulder.x, shoulder.y, z)
      upper.rotation.z = Math.atan2(ey - shoulder.y, ex - shoulder.x)
      upper.scale.x = Math.hypot(ey - shoulder.y, ex - shoulder.x)
      lower.position.set(ex, ey, z)
      lower.rotation.z = Math.atan2(handY - ey, handX - ex)
      lower.scale.x = Math.hypot(handY - ey, handX - ex)
      if (fall) {
        lower.updateMatrixWorld()
        lift = Math.max(lift, support(lower, 1, 0, 0, 1.5), support(lower, 0, 0, 0, 1.6))
      }
    }
    body.position.y += Math.max(0, lift)
    fire.visible = bike.turbo || bike.surge > 0
    fire.scale.y = 11 + Math.sin(t * 70) * 4
    fire.position.set(-22 - fire.scale.y / 2, 12, 2)
  }
}
