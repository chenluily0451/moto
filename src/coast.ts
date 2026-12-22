import { surface, brushes, random } from './pixels'
export function panorama(w: number, h: number) {
  const c = surface(w, h),
    { rect, dot, line } = brushes(c),
    rnd = random(383)
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#1183ea')
  sky.addColorStop(0.44, '#30bafa')
  sky.addColorStop(0.8, '#91eaff')
  sky.addColorStop(1, '#fff9da')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 65; i++) rect('#ffffff30', rnd() * w, rnd() * h, 5 + rnd() * 40, 1)
  if (h > 390) {
    for (const [x, y] of [
      [w * 0.04, h * 0.52],
      [w * 0.94, h * 0.63],
      [w * 0.21, h * 0.72],
    ]) {
      for (let j = 0; j < 6; j++) {
        const radius = Math.round(5 + 14 * Math.sin((Math.PI * j) / 5))
        dot('#ffffff90', x + j * 12 - 27, y - radius * 0.6, radius + 5, radius)
      }
      rect('#f7ffffaa', x - 51, y + 6, 115, 2)
    }
  }
  return c.canvas
}

export function islands(w: number) {
  const c = surface(w, 410),
    { rect, dot, line } = brushes(c),
    rnd = random(231)
  c.translate(0, 358)
  function cloud(x: number, y: number, s: number) {
    const parts = []
    for (let i = -5; i <= 5; i++) {
      const r = Math.round(s * (6 + (6 - Math.abs(i)) * rnd() * 5))
      parts.push([x + i * 11 * s, y - r * 0.54, r])
    }
    for (let k = 0; k < 3; k++)
      for (const [X, Y, r] of parts) {
        const color = ['#9bdcff', '#d5f7ff', '#fffef3'][k]
        dot(
          color,
          X - k * r * 0.26,
          Y - k * r * 0.31,
          Math.floor(r * (1.4 - k * 0.15)),
          Math.round(r * (1 - k * 0.07)),
        )
        if (k === 2) rect(color, X - r, Y - r * 0.25, r * 2, r * 0.55)
      }
    for (let i = 0; i < 16; i++)
      rect(
        i % 2 ? '#b8ecff' : '#fffef3',
        x + s * (rnd() * 150 - 85),
        y + s * (rnd() * 8 - 9),
        s * (12 + rnd() * 28),
        1 + rnd() * 2,
      )
  }
  cloud(w * 0.06, -55, 1.45)
  cloud(w * 0.22, -32, 1.1)
  cloud(w * 0.52, -24, 0.54)
  cloud(w * 0.94, -71, 1.45)
  cloud(w * 0.78, -51, 1.03)
  cloud(w * 0.15, -142, 0.48)
  cloud(w * 0.83, -161, 0.46)
  for (const [x, y] of [
    [0.205, -106],
    [0.229, -111],
    [0.246, -101],
    [0.745, -120],
    [0.76, -124],
  ]) {
    line('#2467ac', x * w - 3, y, x * w, y + 2)
    line('#2467ac', x * w, y + 2, x * w + 3, y - 1)
  }
  for (let k = 0; k < 3; k++) {
    const colors = [
      ['#78c6ed', '#a5dff3'],
      ['#449bd1', '#65c2e2'],
      ['#267fb0', '#40afbf'],
    ][k]
    for (let i = 0; i < w; i++) {
      const x = i / w
      const height =
        (0.7 + 0.15 * Math.cos(x * 66 + k) + 0.08 * Math.sin(x * 117) + 0.05 * Math.sin(x * 246 + k)) *
          (Math.pow(Math.abs(x - 0.52) * 2, 1.6) * 96 + 45 - 20 * k) -
        12
      const d = Math.round(height + rnd() * 2)
      if (d > 0) {
        rect(colors[0], i, -d, 1, d)
        rect(colors[1], i, -d, 1, Math.floor((0.52 + 0.45 * Math.sin(i * 0.12)) * d * 0.48) + 1)
      }
    }
  }
  rect('#2185c5', 0, 0, w, 48)
  for (let i = 0; i < 13; i++) rect(i % 2 ? '#31b5e5' : '#52d2ec', 0, 3 + i * 3, w, 1 + i * 0.15)
  for (let i = 0; i < 470; i++)
    rect(['#c6fbff', '#81f1ff', '#188bd1', '#e9ffff'][i % 4], rnd() * w, rnd() * 36, 1 + rnd() * 10)
  for (const [u, y, s] of [
    [0.43, 10, 8],
    [0.63, 6, 5],
    [0.7, 23, 14],
    [0.34, 18, 6],
  ]) {
    const x = u * w
    for (let i = 0; i < s; i++) rect('#fffef5', x - i * 0.56, y - s - 2 + i, 1 + i * 0.56)
    line('#ffeac0', x + 2, y - s, x + 2, y - 3, 2)
    rect('#164f8c', x - s * 0.6, y, s + 4, 2)
    rect('#e5faff', x - 1, y + 3, 6)
  }
  function cliff(x: number, y: number, width: number) {
    for (let i = 0; i < width; i++) {
      const top = y + Math.floor(Math.max(0, 0.27 - i / width) * 102 + Math.sin(i * 0.2) * 2 + rnd() * 2)
      const base = 19 + Math.round(Math.sin(i * 0.24) * 2)
      if (base <= top) continue
      rect(
        ['#254e79', '#336e91', '#438a9f'][Math.floor(Math.sin(i * 0.63) * 1.45 + 1.48)],
        x + i,
        top,
        1,
        base - top,
      )
      rect('#1a617b', x + i, top - 4, 1, 7)
      rect('#2ea783', x + i, top - 5, 1, 4)
      rect('#94d456', x + i, top - 6, 1, 2)
      if (rnd() < 0.27) rect('#e4ffff', x + i - 4, base, 9)
      if (rnd() < 0.18) dot('#17766c', x + i, top - 6, 3)
    }
  }
  cliff(w * 0.755, -19, w * 0.25)
  cliff(-w * 0.19, -10, w * 0.43)
  function house(x: number, y: number) {
    rect('#ede6ce', x, y, 16, 10)
    rect('#7bb1bf', x + 10, y, 6, 10)
    rect('#bd3841', x - 1, y - 3, 18, 4)
    rect('#ff7845', x + 1, y - 5, 14, 3)
    rect('#286289', x + 2, y + 3, 2, 3)
    rect('#286289', x + 6, y + 3, 2, 3)
  }
  for (let i = 0; i < 8; i++) house(w * 0.04 + 14 * i, -28 + rnd() * 8)
  house(w * 0.885, -37)
  house(w * 0.81, -32)
  const light = Math.round(w * 0.856)
  for (let i = 0; i < 48; i++) {
    const r = 6 + Math.floor(i / 12)
    rect('#343e67', light - r, -78 + i, r * 2 + 1)
    const red = (i > 9 && i < 22) || i >= 34
    rect(red ? '#c02a3b' : '#93b5ce', light - r + 1, -78 + i, r * 2 - 1)
    rect(red ? '#ff503c' : '#fff9df', light - r + 1, -78 + i, r * 1.24)
    if (i % 13 < 5) rect('#2a4768', light - 2, -78 + i, 2)
  }
  rect('#152f55', light - 11, -80, 23, 3)
  rect('#1a3950', light - 6, -92, 13, 12)
  rect('#ffe675', light - 4, -89, 9, 8)
  rect('#fffbe6', light - 3, -89, 4, 7)
  rect('#182f56', light, -102, 1, 8)
  for (let i = 0; i < 7; i++) rect('#e83933', light - i - 1, -98 + i, i * 2 + 3)
  rect('#192746', light - 8, -92, 17, 2)
  for (let i = -10; i < 12; i += 4) rect('#294760', light + i, -84, 1, 5)
  rect('#21365d', light - 10, -84, 21)
  return c.canvas
}

export function palms(w: number) {
  const c = surface(w, 240),
    { rect, line, dot } = brushes(c),
    rnd = random(72)
  c.translate(0, 235)
  function palm(x: number, h: number, dir: number) {
    const scale = h / 107
    for (let i = 0; i < h; i++) {
      const u = i / h,
        dx = x + dir * 23 * (1 - u) ** 2
      rect('#1c3643', dx - 3, -i, Math.floor(4 + 6 * u))
      rect(i % 6 < 2 ? '#633e37' : '#995539', dx - 2, -i, 2 + 3 * u)
      if (i % 6 === 2) rect('#f9ab56', dx - 2, -i, 3)
    }
    const X = x + dir * 23
    for (const d of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const len = [31, 58, 47, 17][j] * scale,
          slope = [42, 20, -6, -17][j] * scale
        for (let i = 0; i < len; i++) {
          const t = i / len,
            xx = X + i * d,
            yy = -h - slope * t + scale * 37 * t * t
          const thick = Math.floor((1 - t) * 9 * scale + rnd() * 2)
          line('#083b43', xx, yy, xx + d * (thick - 1), yy + thick * 1.7, 2)
          if (i % 6 !== 1)
            line(j % 2 ? '#076455' : '#00816a', xx, yy, xx + d * thick, yy + thick * (0.55 + rnd() * 0.8), 2)
          rect(j === 2 ? '#57a934' : '#37bd62', xx, yy - 1, 2, 2)
          if (i % 7 < 4) rect('#98d942', xx, yy - 2, 2)
        }
      }
    dot('#55382b', X, -h + 7, 4)
  }
  palm(w * 0.135, 77, 1)
  palm(w * 0.028, 139, 1)
  palm(w * 0.98, 110, -1)
  for (let i = 0; i < w; i += 3) {
    const y = -2 - rnd() * 6 - Math.max(0, Math.abs(i / w - 0.5) - 0.29) * rnd() * 100
    dot('#113f4b', i, y, 6)
    dot('#16835e', i, y - 3, 4)
    rect('#92ca45', i - 2, y - 7, 4, 3)
  }
  return c.canvas
}
