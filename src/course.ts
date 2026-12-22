import * as T from 'three'
import { Parts, graphite, rubber, white, alloy, paint, matte, metal } from './model'
import { ground, hills, items, LINE, LAP, FINISH } from './race'
import { surface, random } from './pixels'
import dirt from './textures/dirt_diff.jpg'
import normal from './textures/dirt_nor_gl.jpg'
import rough from './textures/dirt_rough.jpg'

export const tilt = 0.32
export const laneZ = (lane: number) => ((lane - 1.5) * 24) / tilt
const red = 0xfa2712
const yellow = 0xffc000

function decal(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const c = surface(w, h)
  paint(c)
  const texture = new T.CanvasTexture(c.canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
function road(scene: T.Scene, loader: T.TextureLoader) {
  const map = loader.load(dirt),
    normalMap = loader.load(normal),
    roughnessMap = loader.load(rough)
  for (const texture of [map, normalMap, roughnessMap]) {
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.anisotropy = 4
  }
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap,
    color: new T.Color(1.7, 1.26, 0.85),
    normalScale: new T.Vector2(0.7, 0.7),
  })
  const xs = [
    -650,
    ...hills.flatMap((a) => [a.x, a.x + a.up, a.x + a.up + a.top, a.x + a.up + a.top + a.down]),
    FINISH + 1400,
  ]
  const verts: number[] = [],
    uv: number[] = [],
    face: number[] = [],
    sideUV: number[] = []
  for (let i = 1; i < xs.length; i++) {
    const x = xs[i - 1],
      end = xs[i],
      y = ground(x),
      h = ground(end)
    verts.push(x, y, -150, x, y, 150, end, h, 150, x, y, -150, end, h, 150, end, h, -150)
    uv.push(x / 300, 1, x / 300, 0, end / 300, 0, x / 300, 1, end / 300, 0, end / 300, 1)
    face.push(x, -50, 150, end, -50, 150, end, h, 150, x, -50, 150, end, h, 150, x, y, 150)
    sideUV.push(
      x / 160,
      0,
      end / 160,
      0,
      end / 160,
      (h + 50) / 160,
      x / 160,
      0,
      end / 160,
      (h + 50) / 160,
      x / 160,
      (y + 50) / 160,
    )
  }
  function mesh(pos: number[], coords: number[], mat: T.Material) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
    geo.computeVertexNormals()
    const shape = new T.Mesh(geo, mat)
    shape.receiveShadow = true
    scene.add(shape)
    return shape
  }
  mesh(verts, uv, material)
  mesh(face, sideUV, new T.MeshStandardMaterial({ map, normalMap, color: 0xb38566 }))
  const stripes = decal(1024, 1024, (c) => {
    const rng = random(861)
    for (let j = 0; j <= 4; j++) {
      const y = j * 256
      c.fillStyle = '#fff1c7ad'
      for (let x = 0; x < 1024; x += 128) c.fillRect(x, y - 3, 77, 6)
      if (j === 4) break
      for (let i = 0; i < 175; i++) {
        const dy = (rng() + rng() + rng() - 1.5) * 52
        c.fillStyle = rng() < 0.8 ? '#4620000d' : '#ffcf8112'
        c.fillRect(rng() * 1100 - 140, y + 128 + dy, 40 + rng() * 180, rng() * 9 + 1)
      }
      for (let x = 0; x < 1024; x += 13) {
        c.fillStyle = '#4b221542'
        c.fillRect(x, y + 123 + Math.sin(x * 0.012) * 14, 6, 18)
      }
    }
    c.fillStyle = '#ffe4ad'
    c.fillRect(0, 0, 1024, 9)
    c.fillRect(0, 1015, 1024, 9)
  })
  stripes.wrapS = T.RepeatWrapping
  mesh(
    verts,
    uv,
    new T.MeshBasicMaterial({
      map: stripes,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  )
}

function fenceTexture() {
  return decal(1536, 96, (c) => {
    c.fillStyle = '#1a2336'
    c.fillRect(0, 0, 1536, 96)
    for (let i = 0; i < 16; i++) {
      const x = i * 96
      if (i < 5 || i > 10) {
        c.fillStyle = i % 2 ? '#eee9d8' : '#f03514'
        c.fillRect(x, 0, 94, 96)
        c.fillStyle = '#0002'
        c.fillRect(x, 76, 94, 18)
        c.fillStyle = '#fff5'
        c.fillRect(x, 1, 94, 6)
        for (let j = 0; j < 3; j++) {
          c.fillStyle = '#15182425'
          c.fillRect(x + 17 + j * 24, 22, 9, 40)
        }
      }
    }
    c.font = 'italic 1000 68px Arial'
    c.fillStyle = '#fff'
    c.fillText('MOTO', 592, 73)
    c.fillStyle = '#ff532a'
    c.fillText('RUSH', 791, 73)
    for (const x of [493, 993])
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.moveTo(x + i * 20, 68)
        c.lineTo(x + i * 20 + 20, 28)
        c.strokeStyle = '#ffcc15'
        c.lineWidth = 11
        c.stroke()
      }
  })
}
function palm(parts: Parts, x: number, height: number, seed: number) {
  const rng = random(seed)
  const z = -182 - rng() * 40,
    lean = 46 * (rng() - 0.5)
  for (let i = 0; i < 13; i++) {
    const u = i / 13,
      v = (i + 1) / 13
    parts.rod(
      i % 3 === 0 ? 0x885132 : 0x69422a,
      [x + lean * u * u, height * u, z],
      [x + lean * v * v, height * v, z],
      4.2 - u * 2.4,
      matte,
      3.85 - v * 2.35,
      7,
    )
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a),
      length = height * (0.32 + rng() * 0.22),
      peak = height * (0.16 + rng() * 0.44) - i * 1.2
    const at = (f: number, side = 0): [number, number, number] => [
      x + lean + length * f * dx + side * dz,
      height + peak * f - height * 0.41 * f * f - Math.abs(side) * 0.5,
      z + length * f * dz - side * dx,
    ]
    const col = [0x578d17, 0x24651b, 0x135b28, 0x749e22][i % 4]
    for (let j = 0; j < 10; j++) {
      const u = j / 10
      parts.rod(col, at(u), at(u + 0.1), 1.17, matte, 0.69, 4)
      for (const side of [-1, 1]) {
        const dist = (1 - u * 0.77) * (8 + rng() * 8)
        const p = at(u + 0.13, side * dist)
        p[1] -= dist * 0.55
        parts.rod(col, at(u), p, 2.6 - u * 1.4, matte, 0.1, 4)
      }
    }
  }
}
function landscape(scene: T.Scene) {
  const parts = new Parts(),
    rng = random(178)
  const fence = fenceTexture()
  fence.wrapS = T.RepeatWrapping
  fence.repeat.x = 4
  const boardMat = new T.MeshStandardMaterial({ map: fence })
  const strip = new T.Group()
  const board = new T.Mesh(new T.PlaneGeometry(1024, 15), boardMat)
  board.position.set(512, 7, -151)
  strip.add(board)
  parts.box(0xdad8c8, [512, 15, -155], [1024, 1.5, 10])
  parts.box(graphite, [512, 0, -155], [1024, 3, 10])
  const blades: number[] = [],
    tints: number[] = []
  // Individually bent blades along the top of the fence in one draw call.
  for (let i = 0; i < 2600; i++) {
    const x = rng() * 1024,
      z = -159 - rng() * 13
    const h = (0.53 + 0.31 * Math.cos(x * 0.049) + 0.16 * Math.sin(x * 0.077)) * rng() * 17 + 12
    const lean = rng() * 17 - 8.5
    blades.push(x - 2, 7, z, x + 2, 7, z, x + lean, h, z + 4)
    const color = new T.Color([0x317028, 0x449925, 0x9ab832, 0x6aa61b][i % 4])
    tints.push(0.01, 0.04, 0.01, 0.03, 0.11, 0.025, color.r, color.g, color.b)
  }
  const tuft = new T.BufferGeometry()
  tuft.setAttribute('position', new T.Float32BufferAttribute(blades, 3))
  tuft.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  strip.add(new T.Mesh(tuft, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  for (let i = 0; i < 85; i++) {
    const x = i * 12 + rng() * 5,
      z = -165 - rng() * 15
    const h = 6 + rng() * 4
    parts.add(
      new T.IcosahedronGeometry(1, 0).scale(15, h, 14),
      [0x285b30, 0x314828, 0x637f19, 0x185728][i % 4],
      [x, 6, z],
    )
  }
  parts.build(strip, false)
  for (const [x, h] of [
    [592, 104],
    [676, 69],
    [884, 121],
    [954, 80],
  ]) {
    const tree = new Parts()
    palm(tree, x, h, x)
    tree.build(strip, false)
  }
  const second = strip.clone()
  scene.add(strip, second)
  return (left: number) => {
    strip.position.x = Math.floor((left - 80) / 1024) * 1024
    second.position.x = strip.position.x + 1024
  }
}

function features(scene: T.Scene) {
  const parts = new Parts()
  for (const x of [LINE, LAP + LINE, FINISH + LINE]) {
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 3; j++)
        parts.box(
          (i + j) % 2 ? white : rubber,
          [x + j * 6 + 3, 0.16, -150 + 18.75 * (i + 0.5)],
          [6, 0.3, 18.75],
        )
    for (let i = 0; i < 4; i++) {
      const bx = x - LINE + (2 - i) * 47
      parts.box(white, [bx, 0.12, laneZ(i) + 30], [62, 0.22, 3])
      parts.box(white, [bx - 30, 0.12, laneZ(i) + 13], [2, 0.22, 34])
    }
    parts.rod(graphite, [x + 8, 0, -148], [x + 8, 45, -148], 1.1, metal)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++)
        parts.box(
          (i + j) % 2 ? white : rubber,
          [x + 11 + i * 5, 42 - j * 5, -148 + Math.sin(i) * 1.6],
          [5, 5, 0.65],
        )
  }
  for (const h of hills) {
    const x = h.x - 32
    parts.box(alloy, [x, 17, -145], [2.5, 34, 2.5], metal)
    parts.box(rubber, [x, 35, -145], [29, 19, 2])
    parts.box(yellow, [x, 35, -143.9], [27, 17, 0.4])
    for (const dx of [-6, 4])
      for (const side of [-1, 1])
        parts.box(rubber, [x + dx, 35 + side * 3, -143.55], [9, 4, 0.4], matte, -side * 0.8)
  }
  parts.build(scene, false)
  const log = new Parts()
  log.box(rubber, [11, 4, 0], [22, 8, 62])
  for (let i = 0; i < 6; i++) {
    log.box(i % 2 ? rubber : yellow, [11, 8, i * 10 - 25], [22, 1, 10])
  }
  log.box(yellow, [11, 4, 31], [21, 7, 1])
  for (const dx of [5, 15]) log.box(rubber, [dx, 4, 32], [4, 8, 0.5], matte, -0.5)
  const high = new Parts()
  high.box(graphite, [17, 13, 0], [34, 26, 61])
  high.box(red, [17, 14, 31], [31, 25, 2], paint)
  high.box(red, [17, 26, 0], [31, 2, 58])
  high.rod(white, [17, 16, 32], [17, 16, 33], 11, paint, 11, 28)
  high.rod(0xe71912, [17, 16, 33], [17, 16, 34], 9.5, paint, 9.5, 28)
  high.box(white, [17, 16, 34.3], [14, 4, 1])
  for (const x of [4, 30]) {
    high.box(rubber, [x, 27, 21], [6, 4, 7])
    high.ball(0xffac0f, [x, 30, 21], [3.2, 4, 3.2], paint)
  }
  for (let i = 0; i < 6; i++) {
    high.box(i % 2 ? red : white, [17, 27, i * 9 - 22], [30, 0.5, 9])
    high.box(i % 2 ? red : white, [-54 + i * 10, 0.23, 0], [10, 0.4, 60])
  }
  const cool = new Parts()
  cool.box(0x00c9ff, [40, 0.2, 0], [80, 0.4, 62], paint)
  for (let i = 0; i < 4; i++)
    for (const side of [-1, 1]) cool.rod(white, [i * 18 + 9, 0.45, side * 20], [i * 18 + 16, 0.45, 0], 2.6)
  const mud = new Parts()
  mud.ball(0x53291d, [34, 0, 0], [34, 1.1, 34], paint)
  for (let i = 0; i < 8; i++) mud.ball(0x38211c, [9 + i * 7, 0, Math.sin(i) * 13], [7, 3, 9])
  const root = new T.Group()
  const models = {
    log: log.build(root),
    wall: high.build(root),
    cool: cool.build(root, false),
    mud: mud.build(root, false),
  }
  const props = items.map((item) => {
    const model = models[item.kind].clone()
    model.position.set(item.x, ground(item.x), laneZ(item.lane))
    scene.add(model)
    return model
  })
  return (left: number, right: number) => {
    for (const p of props) p.visible = p.position.x > left - 100 && p.position.x < right + 80
  }
}

export function course(scene: T.Scene, loader: T.TextureLoader) {
  road(scene, loader)
  const backdrop = landscape(scene),
    props = features(scene)
  return (left: number, w: number) => {
    backdrop(left)
    props(left, left + w)
  }
}
