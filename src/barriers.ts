import { brushes, surface } from './pixels'

// Shared pixel textures. Local y = 0 marks the far edge of the occupied lane.
const edge = '#15172b'
export function barrierTextures() {
  const wall = surface(48, 64)
  {
    const { rect: r, dot, line } = brushes(wall)
    wall.translate(4, 38)
    r('#57223299', 2, 15, 40, 8)
    // Raised top, end cap, and riveted front panel.
    for (let i = 0; i < 9; i++) {
      r(edge, 8 - i, -21 + i, 32, 34)
    }
    for (let i = 0; i < 7; i++) {
      r('#941730', 32 + i, -13 - i, 1, 31)
      r('#ff8057', 8 - i, -19 + i, 29)
      r('#ffcf97', 8 - i, -19 + i, 8)
    }
    r(edge, 0, -13, 32, 34)
    r('#c72234', 2, -11, 28, 29)
    r('#ff412a', 2, -11, 28, 20)
    r('#ffbd8c', 2, -11, 28, 2)
    for (let i = 0; i < 6; i++) {
      for (const x of [2, 12, 22]) r('#fffce1', x + 5 - i, 12 + i, 4)
    }
    r(edge, 1, 9, 30, 2)
    for (const x of [0, 25]) {
      r(edge, x, 17, 7, 5)
      r('#657896', x + 1, 18, 5)
      r(edge, x + 1, -10, 5, 18)
      r('#7888a4', x + 2, -10, 2, 16)
      r('#ebfaff', x + 2, -8, 2, 2)
    }
    dot(edge, 15, -1, 12)
    dot('#fffbee', 15, -1, 10)
    dot('#eb1627', 15, -1, 8)
    r('white', 9, -3, 13, 5)
    for (const x of [2, 24]) {
      r(edge, x, -22, 7, 9)
      r('#ff4120', x + 1, -21, 5, 6)
      r('#fff67e', x + 2, -21, 3, 4)
    }
    for (const y of [-7, 4, 13]) line('#ff935c', 32, y, 37, y - 5, 2)
  }
  const low = surface(32, 36)
  {
    const { rect: r } = brushes(low)
    low.translate(2, 10)
    r('#65333199', 1, 16, 28, 7)
    for (let i = 0; i < 14; i++) {
      const x = 5 - Math.floor(i / 3)
      r(edge, x, i - 7, 22, 15)
    }
    for (let i = 0; i < 12; i++) {
      const x = 5 - Math.floor(i / 3)
      r('#ffdb21', x + 2, i - 5, 18)
      for (let j = 0; j < 18; j++) {
        if ((j + i) % 10 < 5) r('#222439', x + 2 + j, i - 5)
      }
    }
    r('#ffef79', 3, 7, 18, 2)
    r('#ffa808', 3, 9, 18, 8)
    r('#c7600c', 3, 17, 18, 2)
    for (let i = 0; i < 7; i++) {
      for (const x of [3, 12]) r(edge, x + 4 - Math.floor(i * 0.6), 10 + i, 5)
    }
  }
  return { wall: wall.canvas, low: low.canvas }
}
