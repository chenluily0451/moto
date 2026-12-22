import { fallPose } from './fall'
import { brushes, random, surface } from './pixels'
import { panorama, islands, palms } from './coast'
import { Race, chassis, ground, hills, items, LAP, LINE, FINISH, clamp } from './race'
import { barrierTextures } from './barriers'

const ink = '#11172c'
const colors = [
  ['#ff3a23', '#aa132d', '#ff9462'],
  ['#67ee46', '#0a875b', '#cbff70'],
  ['#297bff', '#24369d', '#64eaff'],
  ['#ffcd13', '#e46914', '#fff782'],
]
function sprite(id: number) {
  const c = surface(64, 52),
    { rect: r, dot: d, line: l } = brushes(c)
  c.translate(32, 40)
  const [a, b, hi] = colors[id],
    white = '#fffce7',
    steel = '#91acbf'
  for (const x of [-16, 16]) {
    d(ink, x, 0, 10)
    d('#46516a', x, -1, 8)
    d(ink, x, 0, 8)
    d(steel, x, 0, 6)
    d('#233451', x, 0, 5)
    for (let i = 0; i < 8; i++) {
      const rad = (i * Math.PI) / 4
      l(steel, x, 0, x + Math.cos(rad) * 5, Math.sin(rad) * 5)
      r(ink, x + Math.cos(rad) * 10 - 1, Math.sin(rad) * 10 - 1, 3, 3)
    }
    d(ink, x, 0, 3)
    d('#ffc75e', x, 0, 1)
  }
  l(ink, -17, -2, 2, -5, 4)
  l(steel, -16, -1, 1, -4, 2)
  l(ink, -21, -16, 0, -10, 6)
  l(ink, 0, -9, 11, -17, 5)
  l(ink, 7, -20, 14, -1, 4)
  l('#ef8f33', 8, -20, 15, -1, 2)
  l(white, 10, -14, 15, 0)
  d(ink, -1, -5, 7)
  d('#546379', 0, -5, 4)
  r(white, -3, -7, 6)
  r(steel, -3, -5, 5)
  r(ink, -27, -16, 11, 4)
  r(steel, -26, -15, 9, 2)
  r(ink, -23, -18, 8, 3)
  l(a, -23, -17, -6, -13, 3)
  l(hi, -22, -17, -9, -14)
  l(b, -18, -13, -10, -9, 3)
  l(white, -15, -12, -9, -11, 3)
  d(ink, 5, -14, 6, 5)
  d(a, 5, -14, 5, 3)
  l(hi, 2, -15, 6, -17)
  r(ink, 10, -14, 13, 4)
  r(a, 11, -14, 11, 3)
  r(hi, 12, -14, 9)
  r(a, 22, -12, 2, 2)
  l(ink, 8, -20, 12, -14, 4)
  l(white, 9, -19, 13, -14, 2)
  // Boots, knee, racing jersey and bent arms
  l(ink, -9, -20, 0, -16, 7)
  l(ink, 0, -15, -6, -6, 5)
  r(ink, -6, -5, 9, 4)
  l(b, -9, -19, 0, -15, 4)
  l(a, -8, -19, 0, -16, 3)
  l(white, -6, -19, 0, -17)
  l(a, 0, -14, -3, -10, 3)
  l(white, -3, -10, -5, -6, 3)
  r(steel, -5, -5, 4, 2)
  l(ink, -12, -24, -3, -32, 10)
  l(b, -11, -24, -3, -31, 8)
  l(a, -11, -24, -4, -31, 6)
  l(white, -10, -24, -6, -27, 3)
  l(hi, -10, -24, -4, -30)
  r(ink, 5, -23, 6, 3)
  l(ink, 0, -29, 3, -22, 5)
  l(ink, 3, -22, 9, -23, 4)
  l(a, 0, -28, 3, -22, 3)
  l(white, 3, -21, 7, -22, 2)
  r(steel, 8, -22, 3)
  // Helmet, peak and goggles
  d(ink, 3, -33, 8, 7)
  d(a, 3, -33, 7, 6)
  r(b, -3, -32, 12, 4)
  r(white, -2, -36, 11, 5)
  r(a, -3, -36, 6, 3)
  r(hi, 0, -38, 5)
  r(ink, 4, -36, 9, 6)
  r('#1abaff', 6, -35, 5, 3)
  r('#bcffff', 6, -35, 3, 2)
  r(ink, 5, -38, 11, 3)
  r(a, 5, -38, 10, 2)
  r(white, 10, -38, 5)
  r(ink, 6, -31, 8, 5)
  r(a, 5, -31, 8, 3)
  r(white, 7, -30, 5)
  r(ink, 1, -32, 2, 2)
  return c.canvas
}

function dirtTile() {
  const c = surface(384, 24),
    { rect } = brushes(c),
    rng = random(354)
  rect('#e9904a', 0, 0, 384, 24)
  for (let i = 0; i < 155; i++) {
    const x = rng() * 384,
      y = rng() * 24
    rect(['#c76839', '#f6ab5c', '#e07c40', '#ffb464'][i % 4], x, y, rng() * 6 + 1, 1 + (i % 9 === 0 ? 1 : 0))
  }
  for (let i = 0; i < 384; i += 24) rect('#ffd174', i, 0, 13, 1)
  return c.canvas
}
export class View {
  c: CanvasRenderingContext2D
  w = 640
  h = 340
  bikes = colors.map((_, i) => sprite(i))
  dirt = dirtTile()
  textures = barrierTextures()
  sky!: HTMLCanvasElement
  coast!: HTMLCanvasElement
  trees!: HTMLCanvasElement
  constructor(canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d', { alpha: false, willReadFrequently: true })!
    this.resize()
  }
  resize() {
    const { canvas } = this.c
    const ratio = canvas.clientWidth / canvas.clientHeight
    this.w = Math.round(clamp(Math.max(284 * ratio, Math.min(380 * ratio, 640)), 428, 860))
    this.h = Math.round(clamp(this.w / ratio, 258, 790))
    canvas.width = this.w
    canvas.height = this.h
    this.c.imageSmoothingEnabled = false
    this.sky = panorama(this.w, this.h - 140)
    this.coast = islands(this.w)
    this.trees = palms(this.w)
  }
  draw(race: Race, t: number, menu: boolean) {
    const { w, h, c } = this,
      { rect: r, dot: d, line: l, text } = brushes(c)
    const p = race.player
    const cam = Math.round(p.x - Math.max(138, w * 0.278))
    const road = h - 108
    const travel = Math.floor(p.x)
    c.drawImage(this.sky, 0, 0, w, road - 32)
    const repeat = (img: HTMLCanvasElement, y: number, s: number) => {
      const start = -Math.round(travel * s) % w
      c.drawImage(img, start, y)
      if (start) c.drawImage(img, start + w, y)
    }
    repeat(this.coast, road - 49 - 358, 0.025)
    repeat(this.trees, road - 14 - 235, 0.15)
    // Alternating guard rail segments and course markers
    r('#203851', 0, road - 18, w, 18)
    r('#faf3cd', 0, road - 18, w, 2)
    r('#668093', 0, road - 16, w)
    for (let x = -(travel % 64); x < w; x += 64) {
      r('#f14d35', x, road - 14, 32, 10)
      r('#ff8a49', x, road - 14, 32, 2)
      r('#fff6d7', x + 32, road - 14, 32, 10)
      r('#a8bbbf', x + 32, road - 7, 32, 3)
      r('#962f37', x, road - 7, 32, 3)
      r('#49283b', x, road - 14, 1, 10)
    }
    const marker = (x: number, sign: number) => {
      r(ink, x + 10, road - 34, 3, 19)
      r(ink, x - 1, road - 43, 29, 19)
      r('#ffbe18', x, road - 42, 27, 17)
      for (let i = 0; i < 2; i++) {
        const a = x + 4 + i * 10
        l(ink, a, road - 40, a + 5 * sign, road - 35, 4)
        l(ink, a + 5 * sign, road - 35, a, road - 30, 4)
      }
    }
    for (const hill of hills) {
      const x = hill.x - cam - 28
      if (x > -38 && x < w) marker(x, 1)
    }
    r('#954437', 0, road - 2, w, 120)
    r('#ffcb69', 0, road - 2, w, 3)
    for (let j = 0; j < 4; j++) {
      const y = road + j * 24
      for (let x = -(travel % 384); x < w; x += 384) c.drawImage(this.dirt, x, y)
    }
    for (const x of [LINE - cam, LINE + LAP - cam, LINE + FINISH - cam]) {
      if (x < -30 || x > w + 100) continue
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 3; j++) r((j + i) % 2 ? '#fff9da' : '#272538', x + j * 6, road + i * 6, 6, 6)
      for (let i = 0; i < 4; i++) {
        const bx = x - LINE + (2 - i) * 47 - 32
        r('#fff0b2', bx, road + 22 + i * 24, 63, 2)
        r('#fff0b2', bx, road + 10 + i * 24, 2, 12)
      }
      r(ink, x + 6, road - 37, 3, 37)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 6; j++) r((i + j) % 2 ? '#fff9da' : ink, x + 9 + j * 5, road - 37 + i * 5, 5, 5)
    }
    // Project each cross-section across all four lanes.
    for (const hill of hills) {
      const x0 = hill.x - cam,
        end = x0 + hill.up + hill.top + hill.down
      if (x0 > w || end < 0) continue
      for (let x = Math.max(x0, 0); x < Math.min(w, end); x++) {
        const y = Math.round(ground(x + cam))
        const color = x < x0 + hill.up ? '#f79c48' : x < x0 + hill.up + hill.top ? '#ffc461' : '#d97839'
        r(color, x, road - y, 1, 96)
        r('#683237', x, road - y - 2, 1, 2)
        for (let j = 0; j < 4; j++) {
          const a = road - y + j * 24
          if ((x + cam) % 22 < 13) r('#ffda76', x, a)
          const z = ((x + cam) >> 2) * (j + 5)
          r('#b34d2e66', x, a + 3 + (z % 18))
          r('#fff99e77', x, a + 3 + ((z + 8) % 18))
        }
        r('#74343a', x, road + 96 - y, 1, y + 8)
        r('#af502c', x, road + 99 - y, 1, y + 1)
        r('#f68d39', x, road + 97 - y, 1, Math.min(7, y + 2))
        if ((x + cam) % 12 < 6) r('#cb6631', x, road + 101 - y, 1, y * 0.6)
      }
    }
    let warnWall = false
    for (const a of items) {
      const x = a.x - cam,
        y = road + Math.round(a.lane * 24) - Math.round(ground(a.x))
      if (x < -90 || x > w + 60) continue
      if (a.kind === 'mud') {
        d('#9d4930', x + 34, y + 12, 35, 9)
        d('#5b2e30', x + 34, y + 11, 31, 7)
        for (let i = 0; i < 8; i++) r('#a85c38', x + i * 7 + 5, y + 8 + ((i * 7) % 9), 7, 2)
      } else if (a.kind === 'log') {
        c.drawImage(this.textures.low, x - 2, y - 10)
      } else if (a.kind === 'wall') {
        warnWall ||= p.target === a.lane && a.x > p.x + 24 && a.x - p.x < Math.max(230, p.speed)
        r('#9a2836', x - 58, y + 2, 62, 20)
        for (let i = 0; i < 5; i++) l('#fff3d7', x - 57 + i * 11, y + 18, x - 51 + i * 11, y + 3, 3)
        c.drawImage(this.textures.wall, x - 4, y - 38)
        if (Math.floor(t * 4) % 2) {
          for (const dx of [5, 27]) {
            d('#ff531947', x + dx, y - 19, 8)
            d('#ffff98', x + dx, y - 19, 3)
          }
        }
      } else {
        r('#106890', x, y + 2, 80, 21)
        r('#00d2f4', x + 2, y + 3, 76, 17)
        for (let z = x + 9; z < x + 75; z += 14) {
          l('#fff', z, y + 5, z + 5, y + 10, 4)
          l('#fff', z + 5, y + 10, z, y + 15, 4)
        }
      }
    }
    for (const b of [...race.bikes].sort((a, b) => a.lane - b.lane)) {
      const fall = fallPose(b)
      const x = Math.round(fall?.x ?? b.x) - cam
      if (x < -40 || x > w + 40) continue
      const y = road + Math.round((fall?.lane ?? b.lane) * 24) + 17
      const height = fall
        ? Math.max(fall.height, ground(fall.x) + 10 + 16 * Math.abs(Math.sin(fall.pitch)))
        : chassis(b).height + 10
      const z = y - Math.round(height)
      d('#66333288', x, y - Math.round(ground(fall?.x ?? b.x)), 26, 4)
      if (b.shield && !b.stun && ((t * 12) | 0) % 2) c.globalAlpha = 0.48
      if (!b.airborne && b.speed > 60) {
        for (let i = 0; i < 10; i++) {
          const f = (t * 3 + 0.31 * i) % 1
          r(i % 2 ? '#ffd382' : '#ab4a2f', x - 21 - f * 34, y - b.y - f * i * 1.4, 4 - f * 2, 2)
        }
      }
      c.save()
      c.translate(x, z)
      c.rotate(-(fall?.pitch ?? b.pitch))
      if (b.turbo || b.surge) {
        const size = 10 + Math.floor(5 * Math.sin(t * 65))
        r('#ff551d', -26 - size, -15, size, 4)
        r('#ffed58', -22 - size, -15, size, 2)
      }
      c.drawImage(this.bikes[b.id], -32, menu && Math.sin(t * 18 + b.id * 5) > 0.65 ? -41 : -40)
      if (b.speed > 0) {
        const rotation = b.x / 9
        for (const wheel of [-16, 16])
          for (let i = 0; i < 4; i++) {
            const angle = rotation + (i * Math.PI) / 2
            r('#f5f7ed', wheel + Math.cos(angle) * 6, Math.sin(angle) * 6, 2)
          }
      }
      c.restore()
      c.globalAlpha = 1
      if (b.stun > 0.77 && b.event === '被绊倒') {
        const radius = (1.1 - b.stun) * 85
        for (let i = 0; i < 9; i++) {
          const dx = Math.cos(i * 2.4),
            dy = Math.sin(i * 2.4)
          l(
            i % 2 ? '#ff6424' : '#fff78a',
            x + 16 + dx * radius,
            z + dy * radius,
            x + 16 + dx * (radius + 6),
            z + dy * (radius + 6),
            2,
          )
        }
      }
      if (!b.id) {
        const ty = Math.max(15, Math.round(z - 48 + Math.sin(t * 4) * 1.5))
        const label = b.flash ? b.event : '1P',
          width = b.flash ? 50 : 22
        r(ink, x - width / 2, ty - 11, width, 13)
        r(b.flash ? '#ffbe18' : '#ff3e24', x - width / 2 + 1, ty - 10, width - 2, 11)
        for (let k = 0; k < 5; k++) r(ink, x - 4 + k, ty + 2 + k, 9 - 2 * k)
        text(label, x, ty - 1, 9, b.flash ? ink : '#fff')
      }
    }
    if (warnWall) {
      r(ink, w / 2 - 52, 12, 104, 25)
      r('#d51f35', w / 2 - 50, 14, 100, 20)
      text('高墙 · 请换道', w / 2, 28, 12)
    }
    r('#ffcc76', 0, h - 12, w, 2)
    r('#a04a35', 0, h - 10, w, 10)
    for (let x = -(travel % 40); x < w; x += 40) {
      r('#652f35', x, h - 7, 40, 7)
      r('#c96436', x + 1, h - 9, 37, 4)
      r('#ed8742', x + 1, h - 9, 37, 2)
    }
  }
}
