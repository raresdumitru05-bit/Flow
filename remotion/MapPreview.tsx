import { getLength, getPointAtLength } from '@remotion/paths'
import { AbsoluteFill, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { ALLEYS } from '../shared/mapReal'
import { walk } from '../shared/paths'
import { VENUES } from '../shared/world'
import { HEXES, hexAt, hexPath } from '../src/map/geo'
import { MapBuildingsDetailed, MapGroundDetailed, MapLabelsDetailed } from '../src/map/NibiruMapDetailed'

// DATE DEMONSTRATIVE: valurile de aglomerație și plimbăreții de aici sunt inventați doar ca să se vadă
// cum arată harta în mișcare. Nu vin din simularea pe zile.

const FRAMES = 600
const SPEED = 2.2 // unități de hartă pe cadru
const HOT = ['NIBIRU Arena', 'NIBIRU Central Stage', 'Berăria NIBIRU by Ursus'].map((n) => VENUES.findIndex((v) => v.name === n))

/** Fiecare plimbăreț: o listă de drumuri pe alei, cu pauză la capăt. */
const WALKERS = Array.from({ length: 280 }, (_, w) => {
  const legs: { from: number; d: string; len: number; wait: number }[] = []
  const pick = (k: number) => (random(`h${w}-${k}`) < 0.35 ? HOT[Math.floor(random(`t${w}-${k}`) * HOT.length)] : Math.floor(random(`v${w}-${k}`) * VENUES.length))
  let at = pick(0)
  let t = -random(`s${w}`) * 200
  for (let k = 1; t < FRAMES; k++) {
    const to = pick(k)
    const r = walk([VENUES[at].x, VENUES[at].y], [VENUES[to].x, VENUES[to].y])
    if (r.length < 5) continue
    const d = 'M' + r.points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')
    const len = getLength(d)
    legs.push({ from: t, d, len, wait: 40 + random(`w${w}-${k}`) * 160 })
    t += len / SPEED + legs[legs.length - 1].wait
    at = to
  }
  return legs
})

function walkerAt(legs: (typeof WALKERS)[number], frame: number) {
  let leg = legs[0]
  for (const l of legs) if (l.from <= frame) leg = l
  return getPointAtLength(leg.d, Math.max(0, Math.min(leg.len - 0.01, (frame - leg.from) * SPEED)))
}

// Locurile care se umplu, cu cât de plin e fiecare la începutul, mijlocul și sfârșitul clipului.
const SPOTS: [x: number, y: number, sigma: number, levels: [number, number, number]][] = [
  [1345, 800, 62, [0.3, 0.7, 1.05]],
  [1650, 405, 48, [0.15, 1.05, 0.6]],
  [1410, 465, 78, [0.5, 0.42, 0.3]],
  [930, 425, 38, [0.1, 0.45, 0.8]],
  [1510, 590, 40, [0.25, 0.3, 0.2]],
  [1090, 640, 85, [0.22, 0.14, 0.08]],
]

const STATUS = { liber: '#74ca3b', aglomerat: '#f5b83d', foarte: '#ff6a6a' }
// Fiecare treaptă e desenată ca o singură formă, nu ca mii de hexagoane separate.
const BUCKETS: [upTo: number, fill: string, opacity: number][] = [
  [0.07, '#a3a3ad', 0.1],
  [0.2, STATUS.liber, 0.2],
  [0.4, STATUS.liber, 0.36],
  [0.6, STATUS.liber, 0.55],
  [0.72, STATUS.aglomerat, 0.6],
  [0.85, STATUS.aglomerat, 0.78],
  [Infinity, STATUS.foarte, 0.82],
]
const HEX_D = HEXES.map((h) => hexPath(h))

export const MapPreview = ({ underlay }: { underlay: boolean }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const people = WALKERS.map((w) => walkerAt(w, frame)).filter((p) => p !== null)

  const density = HEXES.map(([x, y]) => {
    let d = 0
    for (const [sx, sy, s, levels] of SPOTS)
      d += interpolate(frame, [0, durationInFrames / 2, durationInFrames], levels) * Math.exp(-((x - sx) ** 2 + (y - sy) ** 2) / (2 * s * s))
    return d
  })
  for (const p of people) {
    const i = hexAt(p.x, p.y)
    if (i >= 0) density[i] += 0.14
  }
  const paths = BUCKETS.map(() => '')
  density.forEach((d, i) => (paths[BUCKETS.findIndex(([upTo]) => d < upTo)] += HEX_D[i]))

  const minutes = Math.round(interpolate(frame, [0, durationInFrames], [21 * 60, 23 * 60]))
  const clock = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`

  return (
    <AbsoluteFill
      style={{
        background: '#000',
        fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
        color: '#fff',
        translate: '-27.3px 0px'
      }}
    >
      <svg viewBox="735 160 1160 870" width="100%" height="100%">
        <MapGroundDetailed />
        {underlay && (
          <>
            <image href={staticFile('nibiru-harta-2026.webp')} x="0" y="0" width="2000" height="1050" opacity=".6" />
            {ALLEYS.map((a, i) => (
              <polyline key={i} points={a.map((p) => p.join(',')).join(' ')} fill="none" stroke="#00e5ff" strokeWidth="3" />
            ))}
          </>
        )}
        {!underlay && paths.map((d, i) => <path key={i} d={d} fill={BUCKETS[i][1]} fillOpacity={BUCKETS[i][2]} />)}
        <g fill="#0a0a0a" stroke="#fff" strokeWidth="1.1">
          {people.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="2.6" />
          ))}
        </g>
        <g opacity={underlay ? 0.55 : 1}>
          <MapBuildingsDetailed />
          <MapLabelsDetailed small={false} />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 28, top: 22, fontWeight: 800, fontSize: 26, letterSpacing: 1 }}>
        FLOW <span style={{ fontWeight: 400, fontSize: 18, opacity: 0.7 }}>· harta NIBIRU pe date reale</span>
      </div>
      <div style={{ position: 'absolute', right: 28, top: 22, fontWeight: 800, fontSize: 26 }}>{clock}</div>
      <div style={{ position: 'absolute', left: 28, bottom: 22, display: 'flex', gap: 18, fontSize: 17, alignItems: 'center' }}>
        {[['Gol', '#a3a3ad'], ['Liber', STATUS.liber], ['Aglomerat', STATUS.aglomerat], ['Foarte aglomerat', STATUS.foarte]].map(([t, c]) => (
          <span key={t} style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
            <svg width="18" height="18" viewBox="-9 -9 18 18">
              <path d={hexPath([0, 0], 8)} fill={c} fillOpacity={t === 'Gol' ? 0.35 : 0.85} />
            </svg>
            {t}
          </span>
        ))}
        <span style={{ opacity: 0.6 }}>· aglomerație și puncte demonstrative</span>
      </div>
    </AbsoluteFill>
  )
}
