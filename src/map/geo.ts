import { OUTLINE } from '../../shared/mapReal'
import type { Pt } from '../../shared/paths'

export function inside(poly: Pt[], x: number, y: number): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/** Raza unui hexagon, în unități de hartă (~0,503 m pe unitate). */
export const HEX_R = 8
/** Distanța dintre centrele a două hexagoane vecine. */
export const HEX_STEP = Math.sqrt(3) * HEX_R
const DX = HEX_STEP
const DY = 1.5 * HEX_R
const [X0, Y0] = [740, 175]

/** Centrele hexagoanelor care acoperă incinta reală (conturul din OpenStreetMap). */
export const HEXES: Pt[] = []
const INDEX = new Map<string, number>()
for (let j = 0; Y0 + j * DY < 1205; j++)
  for (let i = 0; X0 + i * DX < 1890; i++) {
    const [x, y] = [X0 + (i + (j % 2) / 2) * DX, Y0 + j * DY]
    if (!inside(OUTLINE, x, y)) continue
    INDEX.set(`${i},${j}`, HEXES.length)
    HEXES.push([x, y])
  }

/** Indexul hexagonului în care cade un punct (aproximare bună pentru desen), sau -1. */
export function hexAt(x: number, y: number): number {
  const j = Math.round((y - Y0) / DY)
  const i = Math.round((x - X0) / DX - (j % 2) / 2)
  return INDEX.get(`${i},${j}`) ?? -1
}

/** Conturul unui hexagon cu vârful în sus, puțin mai mic decât celula, ca să se vadă grila. */
export function hexPath([x, y]: Pt, r = HEX_R - 0.9): string {
  const [w, h] = [(Math.sqrt(3) / 2) * r, r / 2]
  const f = (n: number) => n.toFixed(1)
  return `M${f(x)} ${f(y - r)}L${f(x + w)} ${f(y - h)}L${f(x + w)} ${f(y + h)}L${f(x)} ${f(y + r)}L${f(x - w)} ${f(y + h)}L${f(x - w)} ${f(y - h)}Z`
}
