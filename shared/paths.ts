// Rețeaua de alei pe care se poate merge: aleile reale ale incintei NIBIRU, din OpenStreetMap (shared/mapReal.ts).
// Unități de hartă: 2000 × 1050, y în jos, ~0,503 m pe unitate. Modelul pe zile o folosește doar cu `REALISM` (distanțele pe alei, 10.12).
import { FACILITIES, WALK } from './mapReal'

export type Pt = [number, number]

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

// Doar bucata de rețea din incintă (cea mai mare); promenada de pe malul mării nu e legată de ea.
const MAIN = (() => {
  const adj: number[][] = WALK.nodes.map(() => [])
  for (const [a, b] of WALK.edges) (adj[a].push(b), adj[b].push(a))
  const seen = new Set<number>()
  let best: number[] = []
  WALK.nodes.forEach((_, s) => {
    if (seen.has(s)) return
    const part = [s]
    seen.add(s)
    for (let i = 0; i < part.length; i++) for (const v of adj[part[i]]) if (!seen.has(v)) (seen.add(v), part.push(v))
    if (part.length > best.length) best = part
  })
  return best
})()
const P: Pt[] = MAIN.map((i) => WALK.nodes[i])
const POS = new Map(MAIN.map((n, i) => [n, i]))
const EDGES: [number, number][] = WALK.edges.filter(([a, b]) => POS.has(a) && POS.has(b)).map(([a, b]) => [POS.get(a)!, POS.get(b)!])

const at = (name: string): Pt => FACILITIES.find((f) => f.name === name)!.at
/** Câteva repere, pe rețea: cele două porți, scenele, Arena. */
export const NODE: Record<string, Pt> = Object.fromEntries(
  Object.entries({
    gate_nv: at('Poarta Acces 1'),
    gate_se: at('Poarta Acces 2'),
    center: at('Center Stage'),
    beer: at('Beer Garden'),
    arena: at('Nibiru Arena'),
    hype: at('Hype Play'),
  }).map(([k, p]) => [k, snap(p).at]),
)
const ADJ: number[][] = P.map(() => [])
for (const [a, b] of EDGES) (ADJ[a].push(b), ADJ[b].push(a))

/** Fiecare alee ca segment, pentru desen. */
export const SEGMENTS: [Pt, Pt][] = EDGES.map(([a, b]) => [P[a], P[b]])

/** Cel mai apropiat punct de pe rețea. */
export function snap(p: Pt): { at: Pt; edge: number; d: number } {
  let best = { at: P[0], edge: 0, d: Infinity }
  EDGES.forEach(([a, b], edge) => {
    const [ax, ay] = P[a]
    const [bx, by] = P[b]
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    const at: Pt = [ax + (bx - ax) * t, ay + (by - ay) * t]
    const d = dist(p, at)
    if (d < best.d) best = { at, edge, d }
  })
  return best
}

/** Drumul pe alei dintre două puncte de pe hartă: de la aleea cea mai apropiată de plecare la cea mai apropiată de sosire.
 *  `cost` poate scumpi anumite alei (de câte ori par mai lungi), ca drumul să le ocolească. */
export function walk(from: Pt, to: Pt, cost?: (a: Pt, b: Pt) => number): { points: Pt[]; length: number } {
  const [a, b] = [snap(from), snap(to)]
  let mid: Pt[] = []
  if (a.edge !== b.edge) {
    // Dijkstra cu coadă de priorități pe ~470 de noduri (alei și puncte de mers pe pavaj), din cele două capete ale aleii de plecare.
    // Punctele de pe hartă cer drumuri des, deci căutarea trebuie să fie ieftină.
    const d = P.map(() => Infinity)
    const prev = P.map(() => -1)
    const heap: [number, number][] = []
    const push = (item: [number, number]) => {
      heap.push(item)
      for (let i = heap.length - 1; i > 0; ) {
        const p = (i - 1) >> 1
        if (heap[p][0] <= heap[i][0]) break
        ;[heap[p], heap[i]] = [heap[i], heap[p]]
        i = p
      }
    }
    const pop = () => {
      const top = heap[0]
      const last = heap.pop()!
      if (heap.length) {
        heap[0] = last
        for (let i = 0; ; ) {
          const [l, r] = [2 * i + 1, 2 * i + 2]
          let m = i
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r
          if (m === i) break
          ;[heap[m], heap[i]] = [heap[i], heap[m]]
          i = m
        }
      }
      return top
    }
    for (const n of EDGES[a.edge]) {
      d[n] = dist(a.at, P[n])
      push([d[n], n])
    }
    while (heap.length) {
      const [du, u] = pop()
      if (du > d[u]) continue // intrare veche
      for (const v of ADJ[u]) {
        const w = dist(P[u], P[v]) * (cost?.(P[u], P[v]) ?? 1)
        if (du + w >= d[v]) continue
        d[v] = du + w
        prev[v] = u
        push([d[v], v])
      }
    }
    const [x, y] = EDGES[b.edge]
    let end = d[x] + dist(P[x], b.at) <= d[y] + dist(P[y], b.at) ? x : y
    for (; end >= 0; end = prev[end]) mid.unshift(P[end])
  }
  const points = [a.at, ...mid, b.at]
  let length = 0
  for (let i = 1; i < points.length; i++) length += dist(points[i - 1], points[i])
  return { points, length }
}

/** Punctele de ajutor, la pozițiile măsurate pe harta oficială: cortul medical (nord-vest), punctul medical (sud-est), Help Desk. */
// labelDir: pe ce parte stă eticheta pe harta mică din Info, ca numele să nu se calce între ele
export const HELP: { name: string; at: Pt; labelDir: 'left' | 'right' | 'top' | 'bottom' }[] = [
  { name: 'Cort medical', at: at('Cort Medical'), labelDir: 'right' },
  { name: 'Punct medical', at: at('Medical'), labelDir: 'left' },
  { name: 'Help Desk', at: at('Help Desk'), labelDir: 'top' },
]

/** Cel mai apropiat punct de ajutor, măsurat pe alei, și drumul până la el. */
export function nearestHelp(from: Pt): { name: string; points: Pt[]; length: number } {
  return HELP.map((h) => {
    const r = walk(from, h.at)
    const last = r.points[r.points.length - 1]
    return { name: h.name, points: [...r.points, h.at], length: r.length + dist(last, h.at) }
  }).sort((a, b) => a.length - b.length)[0]
}

/** 10.12: distanțele pe alei între toate perechile de puncte date (în unități de hartă), pentru modelul pe zile.
 *  Fiecare punct intră pe rețea la aleea cea mai apropiată (distanța până la ea se adaugă), apoi merge pe alei.
 *  Se calculează o singură dată: un Dijkstra din fiecare capăt de alee folosit, nu unul pe pereche. */
export function networkDistances(points: Pt[]): Float64Array[] {
  const snaps = points.map((p) => snap(p))
  const ends = [...new Set(snaps.flatMap((s) => EDGES[s.edge]))]
  const fromNode = new Map<number, Float64Array>()
  for (const src of ends) {
    const d = new Float64Array(P.length).fill(Infinity)
    d[src] = 0
    // rețeaua are ~470 de noduri: o căutare simplă, fără coadă de priorități, ajunge
    const done = new Uint8Array(P.length)
    for (;;) {
      let u = -1
      for (let k = 0; k < P.length; k++) if (!done[k] && d[k] < Infinity && (u < 0 || d[k] < d[u])) u = k
      if (u < 0) break
      done[u] = 1
      for (const v of ADJ[u]) {
        const w = d[u] + dist(P[u], P[v])
        if (w < d[v]) d[v] = w
      }
    }
    fromNode.set(src, d)
  }
  return points.map((p, i) =>
    Float64Array.from(points, (q, j) => {
      if (i === j) return 0
      const a = snaps[i]
      const b = snaps[j]
      let best = a.edge === b.edge ? dist(a.at, b.at) : Infinity
      for (const x of EDGES[a.edge])
        for (const y of EDGES[b.edge]) best = Math.min(best, dist(a.at, P[x]) + fromNode.get(x)![y] + dist(P[y], b.at))
      // drumul pe alei nu poate fi mai scurt decât linia dreaptă (aleile care se ating fără nod comun)
      return Math.max(best + a.d + b.d, dist(p, q))
    }),
  )
}
