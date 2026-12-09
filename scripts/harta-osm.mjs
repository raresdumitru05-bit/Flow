// Generează shared/mapReal.ts: incinta reală NIBIRU și împrejurimile, în unitățile hărții (2000 × 1050, y în jos).
// Surse: scripts/data/nibiru-osm.json (© OpenStreetMap contributors, ODbL) și scripts/data/nibiru-facilitati.json
// (poziții și dimensiuni măsurate pe harta oficială, fără geometria ei). Rulare: node scripts/harta-osm.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'))
const osm = read('./data/nibiru-osm.json')
const fac = read('./data/nibiru-facilitati.json')
const A = read('./data/aliniere.json')

const R = 6371008.8
const K = Math.PI / 180
const [lat0, lon0] = A.origine
const toMeters = ([lon, lat]) => [(lon - lon0) * K * R * Math.cos(lat0 * K), (lat - lat0) * K * R]
const det = A.a * A.e - A.b * A.d
const metersToUnits = ([X, Y]) => {
  const [x, y] = [X - A.c, Y - A.f]
  return [(A.e * x - A.b * y) / det, (-A.d * x + A.a * y) / det]
}
const r1 = (v) => Math.round(v * 2) / 2
const U = (lonlat) => metersToUnits(toMeters(lonlat)).map(r1)

// păstrăm doar ce atinge pânza hărții, cu o margine
const near = (pts) => pts.some(([x, y]) => x > -400 && x < 3200 && y > -700 && y < 1700)
const ways = osm.elements.filter((e) => e.type === 'way')
const closed = (g) => g.length > 3 && g[0][0] === g[g.length - 1][0] && g[0][1] === g[g.length - 1][1]
const shapes = (test) =>
  ways
    .filter((e) => test(e.tags))
    .map((e) => ({ name: e.tags.name, closed: closed(e.geometry), pts: e.geometry.map(U) }))
    .filter((s) => near(s.pts))

const OUTLINE = shapes((t) => t.amenity === 'events_venue')[0].pts
const roadKinds = new Set(['residential', 'tertiary', 'unclassified', 'service', 'track', 'living_street'])
const data = {
  OUTLINE,
  FENCES: shapes((t) => t.barrier === 'fence').map((s) => s.pts),
  ALLEYS: shapes((t) => (t.highway === 'pedestrian' || t.highway === 'footway') && !t.tourism).filter((s) => !s.closed).map((s) => s.pts),
  PLAZAS: shapes((t) => t.highway === 'pedestrian').filter((s) => s.closed).map((s) => s.pts),
  LAWNS: shapes((t) => t.leisure === 'garden' || t.landuse === 'grass').map((s) => s.pts),
  BEACHES: shapes((t) => t.natural === 'beach').map((s) => s.pts),
  COAST: shapes((t) => t.natural === 'coastline').map((s) => s.pts),
  PIER: shapes((t) => t.man_made === 'breakwater' || t.tourism === 'attraction' && t.highway === 'pedestrian').map((s) => s.pts),
  WRECK: shapes((t) => t.historic === 'wreck').map((s) => s.pts),
  RUINS: shapes((t) => t.historic === 'ruins').map((s) => s.pts),
  PARKING: shapes((t) => t.amenity === 'parking').map((s) => s.pts),
  CAMPING: shapes((t) => t.tourism === 'camp_site').map((s) => s.pts),
  ROADS: shapes((t) => roadKinds.has(t.highway)).map((s) => ({ name: s.name ?? '', pts: s.pts })),
  RAIL: shapes((t) => t.railway === 'rail').map((s) => s.pts),
  PLATFORM: shapes((t) => t.railway === 'platform').map((s) => s.pts),
  HOUSES: shapes((t) => t.building && t.amenity !== 'events_venue').map((s) => s.pts),
  ENTRANCES: osm.elements.filter((e) => e.type === 'node' && e.tags.entrance).map((e) => ({ name: e.tags.name ?? 'Intrare', at: U([e.lon, e.lat]) })),
}

// facilitățile: un dreptunghi rotit, din centru, dimensiuni și unghi (în metri), adus în unitățile hărții
const FACILITIES = fac.randuri.map(([name, kind, x, y, w, h, deg]) => {
  const a = deg * K
  const corner = (u, v) => metersToUnits([x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]).map(r1)
  return { name, kind, at: metersToUnits([x, y]).map(r1), poly: [corner(-w / 2, -h / 2), corner(w / 2, -h / 2), corner(w / 2, h / 2), corner(-w / 2, h / 2)] }
})

// rețeaua de alei pentru drumuri: nodurile comune se unesc, capetele libere se leagă de cea mai apropiată altă alee (≤ 6 m)
const key = (p) => `${p[0]},${p[1]}`
const nodes = []
const index = new Map()
const id = (p) => {
  if (!index.has(key(p))) {
    index.set(key(p), nodes.length)
    nodes.push(p)
  }
  return index.get(key(p))
}
const edges = new Set()
const owner = []
// marginea piațetelor e și ea mers pe jos, ca aleile despărțite de o piațetă să se lege
;[...data.ALLEYS, ...data.PLAZAS].forEach((line, w) => {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [id(line[i - 1]), id(line[i])]
    if (a !== b) edges.add(a < b ? `${a} ${b}` : `${b} ${a}`)
    owner[a] ??= w
    owner[b] ??= w
  }
})
const degree = nodes.map(() => 0)
for (const e of edges) for (const n of e.split(' ')) degree[n]++
const maxGap = 6 / Math.sqrt(Math.abs(det)) // 6 m în unități
nodes.forEach((p, i) => {
  if (degree[i] !== 1) return
  let best = -1
  let bd = maxGap
  nodes.forEach((q, j) => {
    if (owner[j] === owner[i]) return
    const d = Math.hypot(p[0] - q[0], p[1] - q[1])
    if (d < bd) [bd, best] = [d, j]
  })
  if (best >= 0) edges.add(i < best ? `${i} ${best}` : `${best} ${i}`)
})
// Piațetele și pavajul dintre alei: OpenStreetMap nu le are ca alei, așa că punem puncte de mers la 20 m unul de altul,
// doar în incintă, departe de alei și în afara clădirilor (centrul e în OSM o singură „grădină” cu piațete, deci peluzele intră).
// Nu se desenează: drumurile trec drept peste pavaj și peluze.
const inside = (poly, [x, y]) => {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
const segD = (p, a, b) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}
const alleyD = (p) => Math.min(...data.ALLEYS.flatMap((l) => l.slice(1).map((b, i) => segD(p, l[i], b))))
const STEP = 20 / Math.sqrt(Math.abs(det))
// Arena și Beer Garden sunt spații deschise, prin care se merge; restul construcțiilor nu
const solid = FACILITIES.filter((f) => !['topup', 'info', 'medical', 'poarta', 'backstage', 'arena', 'berarie'].includes(f.kind) || f.name === 'Cort Medical')
const grid = new Map()
const [gx0, gy0] = [Math.min(...OUTLINE.map((p) => p[0])), Math.min(...OUTLINE.map((p) => p[1]))]
for (let i = 0; gx0 + i * STEP < 2000; i++)
  for (let j = 0; gy0 + j * STEP < 1300; j++) {
    const p = [r1(gx0 + i * STEP), r1(gy0 + j * STEP)]
    if (!inside(OUTLINE, p) || solid.some((f) => inside(f.poly, p)) || alleyD(p) < STEP * 0.6) continue
    grid.set(`${i},${j}`, id(p))
  }
for (const [k, n] of grid) {
  const [i, j] = k.split(',').map(Number)
  for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const m = grid.get(`${i + di},${j + dj}`)
    if (m !== undefined) edges.add(n < m ? `${n} ${m}` : `${m} ${n}`)
  }
  // legătura cu cea mai apropiată alee
  let best = -1
  let bd = STEP * 1.3
  nodes.forEach((q, j2) => {
    if ([...grid.values()].includes(j2)) return
    const d = Math.hypot(nodes[n][0] - q[0], nodes[n][1] - q[1])
    if (d < bd) [bd, best] = [d, j2]
  })
  if (best >= 0) edges.add(n < best ? `${n} ${best}` : `${best} ${n}`)
}
console.log('puncte de mers pe pavaj', grid.size)

// bucățile de rețea rămase separate se leagă de cea mai mare prin cea mai scurtă legătură (≤ 25 m), ca orice loc să fie accesibil
const link = 25 / Math.sqrt(Math.abs(det))
for (;;) {
  const comp = nodes.map((_, i) => i)
  const find = (i) => (comp[i] === i ? i : (comp[i] = find(comp[i])))
  for (const e of edges) {
    const [a, b] = e.split(' ').map(Number)
    comp[find(a)] = find(b)
  }
  const size = {}
  nodes.forEach((_, i) => (size[find(i)] = (size[find(i)] ?? 0) + 1))
  const main = Object.entries(size).sort((p, q) => q[1] - p[1])[0][0]
  let best = null
  nodes.forEach((p, i) => {
    if (String(find(i)) === main) return
    nodes.forEach((q, j) => {
      if (String(find(j)) !== main) return
      const d = Math.hypot(p[0] - q[0], p[1] - q[1])
      if (d < link && (!best || d < best.d)) best = { i, j, d }
    })
  })
  if (!best) break
  edges.add(best.i < best.j ? `${best.i} ${best.j}` : `${best.j} ${best.i}`)
}
const WALK = { nodes, edges: [...edges].map((e) => e.split(' ').map(Number)) }

const ts = `// GENERAT de scripts/harta-osm.mjs; nu se editează de mână.
// Date hartă © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright), extrase pe 8.12.2026.
// FACILITIES: poziții și dimensiuni măsurate pe harta oficială NIBIRU (scripts/data/nibiru-facilitati.json).
// Unități: harta de 2000 × 1050, y în jos, ~0,503 m pe unitate (scripts/data/aliniere.json).
import type { Pt } from './paths'

export interface Facility { name: string; kind: string; at: Pt; poly: Pt[] }
${Object.entries(data)
  .map(([k, v]) => `export const ${k}: ${k === 'OUTLINE' ? 'Pt[]' : k === 'ROADS' ? '{ name: string; pts: Pt[] }[]' : k === 'ENTRANCES' ? '{ name: string; at: Pt }[]' : 'Pt[][]'} = ${JSON.stringify(v)}`)
  .join('\n')}
export const FACILITIES: Facility[] = ${JSON.stringify(FACILITIES)}
/** Rețeaua de alei reale, pentru drumuri: noduri și legături. */
export const WALK: { nodes: Pt[]; edges: [number, number][] } = ${JSON.stringify(WALK)}
`
writeFileSync(new URL('../shared/mapReal.ts', import.meta.url), ts)

// verificări: unde stau lucrurile pe pânză și câte componente are rețeaua de alei
const bb = (pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))].map(Math.round)
const comp = nodes.map((_, i) => i)
const find = (i) => (comp[i] === i ? i : (comp[i] = find(comp[i])))
for (const [a, b] of WALK.edges) comp[find(a)] = find(b)
const sizes = {}
nodes.forEach((_, i) => (sizes[find(i)] = (sizes[find(i)] ?? 0) + 1))
console.log('contur', bb(OUTLINE), '| coastă', data.COAST.map(bb), '| cale ferată', data.RAIL.map(bb))
console.log('alei', data.ALLEYS.length, 'piațete', data.PLAZAS.length, 'peluze', data.LAWNS.length, 'case', data.HOUSES.length, 'drumuri', data.ROADS.length, 'facilități', FACILITIES.length)
console.log('rețea: noduri', nodes.length, 'legături', WALK.edges.length, 'componente', Object.values(sizes).sort((a, b) => b - a).slice(0, 6))
