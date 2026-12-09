import { getLength, getPointAtLength } from '@remotion/paths'
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion'
import type { Pt } from '../shared/paths'
import { VENUES } from '../shared/world'
import { OUTLINE, WALK } from '../shared/mapReal'
import { HEX_R, hexPath, inside } from '../src/map/geo'
import { DETAIL_VIEW, MapBuildingsDetailed, MapGroundDetailed, MapLabelsDetailed } from '../src/map/NibiruMapDetailed'

// SCHIȚĂ, cu DATE DEMONSTRATIVE: valurile de aglomerație și plimbăreții sunt inventați doar ca să se vadă harta în mișcare.
// Harta e reală (OpenStreetMap + facilități măsurate); plimbăreții merg pe aleile reale din OpenStreetMap.

// --- drumuri pe aleile reale: Dijkstra pe rețeaua din detail.ts (doar bucata cea mai mare, cea din incintă) ---
const N = WALK.nodes
const ADJ: number[][] = N.map(() => [])
for (const [a, b] of WALK.edges) {
  ADJ[a].push(b)
  ADJ[b].push(a)
}
const MAIN = (() => {
  const seen = new Set<number>()
  let best: number[] = []
  N.forEach((_, s) => {
    if (seen.has(s)) return
    const part = [s]
    seen.add(s)
    for (let i = 0; i < part.length; i++) for (const v of ADJ[part[i]]) if (!seen.has(v)) (seen.add(v), part.push(v))
    if (part.length > best.length) best = part
  })
  return best
})()
const nearest = (p: Pt) => MAIN.reduce((b, i) => (Math.hypot(N[i][0] - p[0], N[i][1] - p[1]) < Math.hypot(N[b][0] - p[0], N[b][1] - p[1]) ? i : b), MAIN[0])
const dist = (a: number, b: number) => Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1])
function route(from: Pt, to: Pt): Pt[] {
  const [s, t] = [nearest(from), nearest(to)]
  const d = new Map<number, number>([[s, 0]])
  const prev = new Map<number, number>()
  const open = new Set([s])
  while (open.size) {
    let u = -1
    for (const i of open) if (u < 0 || d.get(i)! < d.get(u)!) u = i
    open.delete(u)
    if (u === t) break
    for (const v of ADJ[u]) {
      const nd = d.get(u)! + dist(u, v)
      if (nd < (d.get(v) ?? Infinity)) (d.set(v, nd), prev.set(v, u), open.add(v))
    }
  }
  const path: Pt[] = [to]
  for (let u: number | undefined = t; u !== undefined; u = prev.get(u)) path.unshift(N[u])
  return [from, ...path]
}

const FRAMES = 900
const SPEED = 2.2
const HOT = ['NIBIRU Arena', 'NIBIRU Central Stage', 'Berăria NIBIRU by Ursus'].map((n) => VENUES.findIndex((v) => v.name === n))
const WALKERS = Array.from({ length: 260 }, (_, w) => {
  const legs: { from: number; d: string; len: number }[] = []
  const pick = (k: number) => (random(`h${w}-${k}`) < 0.35 ? HOT[Math.floor(random(`t${w}-${k}`) * HOT.length)] : Math.floor(random(`v${w}-${k}`) * VENUES.length))
  let at = pick(0)
  let t = -random(`s${w}`) * 200
  for (let k = 1; t < FRAMES; k++) {
    const to = pick(k)
    const pts = route([VENUES[at].x, VENUES[at].y], [VENUES[to].x, VENUES[to].y])
    const d = 'M' + pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')
    const len = getLength(d)
    if (len < 5) continue
    legs.push({ from: t, d, len })
    t += len / SPEED + 40 + random(`w${w}-${k}`) * 160
    at = to
  }
  return legs
})
const walkerAt = (legs: (typeof WALKERS)[number], f: number) => {
  let leg = legs[0]
  for (const l of legs) if (l.from <= f) leg = l
  return getPointAtLength(leg.d, Math.max(0, Math.min(leg.len - 0.01, (f - leg.from) * SPEED)))
}

// hexagoanele, de data asta în conturul real al incintei
const STEP = Math.sqrt(3) * HEX_R
const HEXES: Pt[] = []
for (let j = 0; 150 + j * 1.5 * HEX_R < 1220; j++)
  for (let i = 0; 730 + i * STEP < 1900; i++) {
    const p: Pt = [730 + (i + (j % 2) / 2) * STEP, 150 + j * 1.5 * HEX_R]
    if (inside(OUTLINE, p[0], p[1])) HEXES.push(p)
  }
const HEX_D = HEXES.map((h) => hexPath(h))
const SPOTS: [number, number, number, [number, number, number]][] = [
  [1345, 800, 62, [0.3, 0.7, 1.05]],
  [1650, 405, 48, [0.15, 1.05, 0.6]],
  [1410, 465, 78, [0.5, 0.42, 0.3]],
  [930, 425, 38, [0.1, 0.45, 0.8]],
  [1510, 590, 40, [0.25, 0.3, 0.2]],
]
const STATUS = { liber: '#74ca3b', aglomerat: '#f5b83d', foarte: '#ff6a6a' }
const BUCKETS: [number, string, number][] = [
  [0.07, '#a3a3ad', 0.08],
  [0.2, STATUS.liber, 0.16],
  [0.4, STATUS.liber, 0.3],
  [0.6, STATUS.liber, 0.48],
  [0.72, STATUS.aglomerat, 0.55],
  [0.85, STATUS.aglomerat, 0.72],
  [Infinity, STATUS.foarte, 0.78],
]

// camera: ansamblu → Food Corner → Arena → plaja și epava → ansamblu (raport 4:3)
const V = DETAIL_VIEW
const SHOTS = [
  { at: 0, cx: V.x + V.w / 2, cy: V.y + V.h / 2, w: V.w },
  { at: 150, cx: V.x + V.w / 2, cy: V.y + V.h / 2, w: V.w },
  { at: 260, cx: 1430, cy: 470, w: 640 },
  { at: 380, cx: 1430, cy: 470, w: 640 },
  { at: 480, cx: 1330, cy: 800, w: 720 },
  { at: 590, cx: 1330, cy: 800, w: 720 },
  { at: 690, cx: 2380, cy: 980, w: 1150 },
  { at: 790, cx: 2380, cy: 980, w: 1150 },
  { at: 900, cx: V.x + V.w / 2, cy: V.y + V.h / 2, w: V.w },
]

export const DetailedPreview = () => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const at = SHOTS.map((s) => s.at)
  const ease = { easing: Easing.inOut(Easing.cubic), extrapolateRight: 'clamp' as const }
  const cx = interpolate(frame, at, SHOTS.map((s) => s.cx), ease)
  const cy = interpolate(frame, at, SHOTS.map((s) => s.cy), ease)
  const w = interpolate(frame, at, SHOTS.map((s) => s.w), ease)
  const h = (w * 3) / 4

  const people = WALKERS.map((l) => walkerAt(l, frame)).filter((p) => p !== null)
  const density = HEXES.map(([x, y]) => {
    let d = 0
    for (const [sx, sy, s, lv] of SPOTS) d += interpolate(frame, [0, durationInFrames / 2, durationInFrames], lv) * Math.exp(-((x - sx) ** 2 + (y - sy) ** 2) / (2 * s * s))
    return d
  })
  const paths = BUCKETS.map(() => '')
  density.forEach((d, i) => (paths[BUCKETS.findIndex(([upTo]) => d < upTo)] += HEX_D[i]))
  const minutes = Math.round(interpolate(frame, [0, durationInFrames], [21 * 60, 23 * 60]))

  return (
    <AbsoluteFill
      style={{
        background: '#000',
        fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
        color: '#fff',
        translate: '25px 0px'
      }}
    >
      <svg viewBox={`${cx - w / 2} ${cy - h / 2} ${w} ${h}`} width="100%" height="100%">
        <MapGroundDetailed />
        {paths.map((d, i) => (
          <path key={i} d={d} fill={BUCKETS[i][1]} fillOpacity={BUCKETS[i][2]} />
        ))}
        <g fill="#0a0a0a" stroke="#fff" strokeWidth="1.1">
          {people.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="2.6" />
          ))}
        </g>
        <MapBuildingsDetailed />
        <MapLabelsDetailed small={w < 1300} />
      </svg>
      <div style={{ position: 'absolute', left: 28, top: 22, fontWeight: 800, fontSize: 26, letterSpacing: 1 }}>
        FLOW <span style={{ fontWeight: 400, fontSize: 18, opacity: 0.7 }}>· harta NIBIRU pe date reale, schiță</span>
      </div>
      <div style={{ position: 'absolute', right: 28, top: 22, fontWeight: 800, fontSize: 26 }}>
        {Math.floor(minutes / 60)}:{String(minutes % 60).padStart(2, '0')}
      </div>
      <div style={{ position: 'absolute', left: 28, bottom: 22, fontSize: 15, opacity: 0.75 }}>
        Date hartă © OpenStreetMap contributors (ODbL) · facilități: poziții măsurate pe harta oficială · aglomerație și puncte demonstrative
      </div>
    </AbsoluteFill>
  )
}
