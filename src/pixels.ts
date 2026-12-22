export function random(seed: number) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
}
export function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d', { willReadFrequently: true })!
}
export function brushes(c: CanvasRenderingContext2D) {
  function rect(color: string, x: number, y: number, w = 1, h = 1) {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function dot(color: string, x: number, y: number, r: number, v = r) {
    for (let i = -v; i <= v; i++) {
      const d = Math.round(r * Math.sqrt(1 - (i * i) / (v * v)))
      rect(color, x - d, y + i, 2 * d + 1)
    }
  }
  function line(color: string, x: number, y: number, X: number, Y: number, s = 1) {
    const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1)
    for (let i = 0; i <= n; i++) rect(color, x + ((X - x) * i) / n, y + ((Y - y) * i) / n, s, s)
  }
  function text(
    str: string,
    x: number,
    y: number,
    size = 8,
    color = '#fff',
    align: CanvasTextAlign = 'center',
  ) {
    c.fillStyle = color
    c.font = '900 ' + size + 'px monospace'
    c.textAlign = align
    c.fillText(str, Math.round(x), Math.round(y))
  }
  return { rect, dot, line, text }
}
