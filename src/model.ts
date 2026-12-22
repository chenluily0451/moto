import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type XYZ = [number, number, number]
export const rubber = 0x151821,
  alloy = 0xb8c6d2,
  white = 0xfffafa,
  gold = 0xffb02f,
  graphite = 0x30333d
export const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.31, metalness: 0.19 })
export const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 })
export const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.27, metalness: 0.58 })
const up = new T.Vector3(0, 1, 0)

// Merge rigid parts by finish while leaving wheels, suspension, torso and limbs articulated.
export class Parts {
  batches = new Map<T.Material, T.BufferGeometry[]>()
  add(g: T.BufferGeometry, color: number, p: XYZ, m: T.Material = matte, rot?: T.Quaternion) {
    if (rot) g.applyQuaternion(rot)
    g.translate(...p)
    const geo = g.index ? g.toNonIndexed() : g
    geo.deleteAttribute('uv')
    const col = new T.Color(color),
      attr = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, col.r, col.g, col.b)
    geo.setAttribute('color', attr)
    if (!this.batches.has(m)) this.batches.set(m, [])
    this.batches.get(m)!.push(geo)
  }
  box(color: number, p: XYZ, dims: XYZ, m = matte, angle = 0) {
    this.add(new T.BoxGeometry(...dims).rotateZ(angle), color, p, m)
  }
  ball(color: number, p: XYZ, dims: XYZ, m = matte, angle = 0) {
    this.add(new T.SphereGeometry(1, 14, 10).scale(...dims).rotateZ(angle), color, p, m)
  }
  rod(color: number, from: XYZ, to: XYZ, r: number, m = matte, end = r, sides = 10) {
    const v = new T.Vector3(...to).sub(new T.Vector3(...from))
    const mid = new T.Vector3(...from).addScaledVector(v, 0.5)
    this.add(
      new T.CylinderGeometry(end, r, v.length(), sides),
      color,
      mid.toArray(),
      m,
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    )
  }
  panel(color: number, outline: number[][], depth: number, z = 0, m = paint) {
    const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
    const g = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.12,
      bevelSegments: 1,
    })
    this.add(g, color, [0, 0, z - depth / 2], m)
  }
  build(parent: T.Object3D, shadow = true) {
    const group = new T.Group()
    for (const [material, geometries] of this.batches) {
      const obj = new T.Mesh(mergeGeometries(geometries), material)
      obj.castShadow = shadow
      obj.receiveShadow = shadow
      group.add(obj)
    }
    parent.add(group)
    this.batches.clear()
    return group
  }
}
