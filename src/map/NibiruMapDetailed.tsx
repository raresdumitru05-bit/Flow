// SCHIȚĂ: harta NIBIRU detaliată, pe date reale. Nu e încă legată de aplicație; se vede în Remotion Studio („HartaDetaliata”).
// Teren, alei, peluze, străzi, mare, plajă, dig, epavă: OpenStreetMap (ODbL). Arena, scene, toalete, puncte medicale, top-up,
// porți: poziții și dimensiuni măsurate pe harta oficială (shared/mapReal.ts). Standurile și planetele: harta noastră, aliniată.
// Aceleași unități ca harta de acum (2000 × 1050, y în jos), deci hexagoanele, punctele și traseele rămân la locul lor.
import type { ReactNode } from 'react'
import { AREAS, VENUES } from '../../shared/world'
import type { Pt } from '../../shared/paths'
import {
  ALLEYS, BEACHES, CAMPING, COAST, ENTRANCES, FACILITIES, FENCES, HOUSES, LAWNS, OUTLINE, PARKING, PIER, PLATFORM, PLAZAS, RAIL, ROADS, RUINS, WRECK,
  type Facility,
} from '../../shared/mapReal'
import { inside } from './geo'
import { C, CAT_COLOR, LANDMARK, SPHERES } from './NibiruMap'

/** Pânza hărții detaliate: campingul la nord, străzile din sud, marea și epava la est. */
export const DETAIL_VIEW = { x: 520, y: -330, w: 2600, h: 1950 }

const pts = (p: Pt[]) => p.map(([x, y]) => `${x},${y}`).join(' ')
const line = (p: Pt[]) => 'M' + p.map(([x, y]) => `${x} ${y}`).join('L')
/** Ca `line`, dar doar bucățile care ating cadrul hărții. Străzile, aleile și calea ferată din OpenStreetMap continuă
 *  zeci de mii de unități în afara lui; desenate întregi, mai ales punctat, făceau zoomul să sacadeze (măsurat pe 10.12). */
const M = 400
const near = (a: Pt, b: Pt) =>
  Math.max(a[0], b[0]) >= DETAIL_VIEW.x - M && Math.min(a[0], b[0]) <= DETAIL_VIEW.x + DETAIL_VIEW.w + M && Math.max(a[1], b[1]) >= DETAIL_VIEW.y - M && Math.min(a[1], b[1]) <= DETAIL_VIEW.y + DETAIL_VIEW.h + M
function vline(p: Pt[]): string {
  let d = ''
  let open = false
  for (let i = 0; i < p.length - 1; i++) {
    if (!near(p[i], p[i + 1])) open = false
    else {
      d += (open ? '' : `M${p[i][0]} ${p[i][1]}`) + `L${p[i + 1][0]} ${p[i + 1][1]}`
      open = true
    }
  }
  return d
}
const centroid = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]
const byKind = (k: string) => FACILITIES.filter((f) => f.kind === k)
const fac = (name: string) => FACILITIES.find((f) => f.name === name)!

// Marea: de la linia țărmului spre est, până dincolo de marginea pânzei.
const SHORE = COAST.flatMap((c) => c.filter(([, y]) => y > -900 && y < 2400))
const SEA: Pt[] = [...SHORE, [3600, SHORE[SHORE.length - 1][1]], [3600, SHORE[0][1]]]

// Copaci în peluzele reale, la poziții fixe: grilă cu abatere, departe de alei, clădiri și standuri.
const segDist = (p: Pt, a: Pt, b: Pt) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}
const nearAlley = (p: Pt, d: number) => ALLEYS.some((l) => l.some((a, i) => i > 0 && segDist(p, l[i - 1], a) < d))
const TREES: [number, number, number][] = (() => {
  let s = 11
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  const out: [number, number, number][] = []
  for (const lawn of LAWNS) {
    const xs = lawn.map((p) => p[0])
    const ys = lawn.map((p) => p[1])
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 24)
      for (let y = Math.min(...ys); y < Math.max(...ys); y += 24) {
        const p: Pt = [x + rnd() * 16 - 8, y + rnd() * 16 - 8]
        if (!inside(lawn, p[0], p[1]) || !inside(OUTLINE, p[0], p[1]) || rnd() < 0.35) continue
        if (nearAlley(p, 14) || FACILITIES.some((f) => inside(f.poly, p[0], p[1]) || Math.hypot(p[0] - f.at[0], p[1] - f.at[1]) < 18)) continue
        if (VENUES.some((v) => Math.hypot(p[0] - v.x, p[1] - v.y) < 16) || SPHERES.some(([sx, sy, r]) => Math.hypot(p[0] - sx, p[1] - sy) < r + 10)) continue
        out.push([p[0], p[1], 5 + rnd() * 5])
      }
  }
  return out.sort((a, b) => a[1] - b[1])
})()

const STALLS = VENUES.filter((v) => !LANDMARK.has(v.name))

/** Stratul de jos: mare, plajă, oraș, parcări, camping, terenul incintei, peluze, alei, Arena și terenurile la nivelul solului. */
export function MapGroundDetailed() {
  const arena = fac('Nibiru Arena')
  return (
    <g>
      <defs>
        <pattern id="nmd-park" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
          <rect width="12" height="12" fill="#16151b" />
          <path d="M0 0V12" stroke="#2c2a34" strokeWidth="1.5" />
        </pattern>
        <pattern id="nmd-camp" width="26" height="22" patternUnits="userSpaceOnUse">
          <rect width="26" height="22" fill="#122019" />
          <path d="M4 16l5-8 5 8z" fill="#f4dbe8" fillOpacity=".35" />
          <path d="M16 8l4-6 4 6z" fill="#bce7ff" fillOpacity=".3" />
        </pattern>
        <pattern id="nmd-field" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <rect width="18" height="18" fill="#231622" />
          <path d="M0 9H18M9 0V18" stroke="#3a2236" strokeWidth="1" />
        </pattern>
        <linearGradient id="nm-led" x1="0" x2="1">
          <stop offset="0" stopColor={C.purple} />
          <stop offset=".5" stopColor={C.pink} />
          <stop offset="1" stopColor={C.purple} />
        </linearGradient>
        {SPHERES.map(([, , , a, b], i) => (
          <radialGradient key={i} id={`nm-s${i}`} cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor={a} />
            <stop offset="1" stopColor={b} />
          </radialGradient>
        ))}
        <linearGradient id="nmd-sea" x1="0" x2="1">
          <stop offset="0" stopColor="#0f2c40" />
          <stop offset="1" stopColor="#071725" />
        </linearGradient>
      </defs>
      <rect x={DETAIL_VIEW.x - 400} y={DETAIL_VIEW.y - 400} width={DETAIL_VIEW.w + 800} height={DETAIL_VIEW.h + 800} fill={C.outside} />

      {/* marea și plaja */}
      <polygon points={pts(SEA)} fill="url(#nmd-sea)" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={line(SHORE)} transform={`translate(${26 + i * 34} ${-8 - i * 10})`} fill="none" stroke={C.seaLine} strokeWidth="2" strokeOpacity={0.6 - i * 0.13} />
      ))}
      {BEACHES.map((b, i) => (
        <polygon key={i} points={pts(b)} fill={C.beach} stroke="#3a352d" strokeWidth="2" />
      ))}
      <path d={line(SHORE)} fill="none" stroke="#6f6a5c" strokeOpacity=".5" strokeWidth="2.5" />

      {/* orașul: drumuri, parcări, camping, calea ferată */}
      {PARKING.map((p, i) => (
        <polygon key={i} points={pts(p)} fill="url(#nmd-park)" stroke="#2c2a34" strokeWidth="2" />
      ))}
      {CAMPING.map((p, i) => (
        <polygon key={i} points={pts(p)} fill="url(#nmd-camp)" stroke="#24382c" strokeWidth="3" />
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {ROADS.map((r, i) => (
          <path key={i} d={vline(r.pts)} stroke="#121117" strokeWidth={r.name ? 22 : 13} />
        ))}
        {ROADS.map((r, i) => (
          <path key={i} d={vline(r.pts)} stroke="#26242d" strokeWidth={r.name ? 17 : 9} />
        ))}
        {ROADS.filter((r) => r.name).map((r, i) => (
          <path key={i} d={vline(r.pts)} stroke="#3a3744" strokeWidth="1.2" strokeDasharray="10 12" />
        ))}
      </g>
      {PLATFORM.map((p, i) => (
        <polygon key={i} points={pts(p)} fill="#2c2a34" stroke="#3d3947" strokeWidth="2" />
      ))}
      <g fill="none">
        {RAIL.map((r, i) => (
          <path key={i} d={vline(r)} stroke="#2a2932" strokeWidth="11" strokeDasharray="2 9" />
        ))}
        {RAIL.map((r, i) => (
          <path key={i} d={vline(r)} stroke="#3b3945" strokeWidth="1.5" />
        ))}
      </g>
      {/* digul spre epavă */}
      <g fill="none" strokeLinecap="round">
        {PIER.map((p, i) => (
          <path key={i} d={line(p)} stroke="#4a4757" strokeWidth="16" />
        ))}
        {PIER.map((p, i) => (
          <path key={i} d={line(p)} stroke="#6b6779" strokeWidth="9" />
        ))}
      </g>

      {/* incinta NIBIRU: o margine mai închisă dedesubt o face să pară ridicată */}
      <polygon points={pts(OUTLINE)} transform="translate(0 7)" fill="#000" stroke="#000" strokeWidth="14" strokeLinejoin="round" />
      <polygon points={pts(OUTLINE)} fill={C.ground} stroke={C.groundEdge} strokeWidth="10" strokeLinejoin="round" />
      {LAWNS.map((l, i) => (
        <polygon key={i} points={pts(l)} fill={C.lawn} stroke="#1a3324" strokeWidth="3" strokeLinejoin="round" />
      ))}
      {PLAZAS.map((p, i) => (
        <polygon key={i} points={pts(p)} fill={C.plaza} />
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {ALLEYS.map((a, i) => (
          <path key={i} d={vline(a)} stroke={C.alleyEdge} strokeWidth="19" />
        ))}
        {ALLEYS.map((a, i) => (
          <path key={i} d={vline(a)} stroke={C.alley} strokeWidth="14" />
        ))}
        {ALLEYS.map((a, i) => (
          <path key={i} d={vline(a)} stroke="#4a4656" strokeWidth="1" strokeDasharray="1 7" />
        ))}
      </g>
      {/* Arena: terenul din interior */}
      <polygon points={pts(arena.poly)} fill="url(#nmd-field)" />
      {/* piațeta MINA și terenurile la nivelul solului */}
      <polygon points={pts(fac('Mina Square').poly)} fill="#46405a" stroke={C.purple} strokeOpacity=".5" strokeWidth="1.5" />
      <Court f={fac('Basketball Court')} color="#c98a6a" fill="#33241f" />
      <Court f={fac('Energy Games Roller Rink')} color={C.purple} fill="#262231" oval />
      {RUINS.map((r, i) => (
        <polygon key={i} points={pts(r)} fill="#2e2b26" stroke="#5c564a" strokeWidth="2" strokeDasharray="4 3" />
      ))}
      {/* gardul incintei */}
      {FENCES.map((f, i) => (
        <path key={i} d={vline(f)} fill="none" stroke="#8d88a0" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="3 4" />
      ))}
    </g>
  )
}

function Court({ f, color, fill, oval }: { f: Facility; color: string; fill: string; oval?: boolean }) {
  const [a, b, c, d] = f.poly
  const mid = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  return (
    <g>
      <polygon points={pts(f.poly)} fill={fill} stroke={color} strokeWidth="1.5" strokeLinejoin={oval ? 'round' : 'miter'} />
      {oval ? (
        <polygon points={pts([mid(a, b), mid(b, c), mid(c, d), mid(d, a)])} fill="none" stroke={color} strokeOpacity=".5" strokeWidth="1.2" />
      ) : (
        <>
          <path d={line([mid(a, b), mid(c, d)])} stroke={color} strokeWidth="1" />
          <circle cx={f.at[0]} cy={f.at[1]} r="4" fill="none" stroke={color} strokeWidth="1" />
        </>
      )}
    </g>
  )
}

/** Un acoperiș pe un poligon oarecare, ridicat cu z: umbra, fața laterală, acoperișul. */
function Roof({ poly, z, top, side, children }: { poly: Pt[]; z: number; top: string; side: string; children?: ReactNode }) {
  const up = poly.map(([x, y]) => [x, y - z] as Pt)
  return (
    <g>
      <polygon points={pts(poly)} fill={side} />
      {poly.map((p, i) => {
        const q = poly[(i + 1) % poly.length]
        return <polygon key={i} points={pts([p, q, up[(i + 1) % poly.length], up[i]])} fill={side} />
      })}
      <polygon points={pts(up)} fill={top} stroke="#000" strokeOpacity=".25" strokeWidth="1" />
      {children}
    </g>
  )
}

const shift = (p: Pt[], dx: number, dy: number) => p.map(([x, y]) => [x + dx, y + dy] as Pt)
/** Cât de înaltă e fiecare construcție și cum arată. */
const STYLE: Record<string, { z: number; top: string; side: string }> = {
  arena: { z: 5, top: '#3a2438', side: '#1e1220' },
  scena: { z: 24, top: '#4a2540', side: '#7a3a6a' },
  backstage: { z: 7, top: '#3d3947', side: '#24222b' },
  berarie: { z: 15, top: '#55506a', side: '#2f2b3a' },
  hype: { z: 13, top: '#2c2835', side: '#1c1a22' },
  lidl: { z: 14, top: '#2d5a8c', side: '#1b3654' },
  teatru: { z: 16, top: '#3b2f5c', side: '#241b3a' },
  medical: { z: 10, top: '#f2f0f7', side: '#8c8a96' },
  wc: { z: 8, top: '#2f5d7c', side: '#1b3648' },
  info: { z: 7, top: C.blue, side: '#5b7d8f' },
  topup: { z: 6, top: C.pink, side: '#8c4f6f' },
  poarta: { z: 9, top: '#4b4658', side: '#2a2732' },
  vip: { z: 3, top: '#3a3122', side: '#1f1a12' },
}
const RAISED = FACILITIES.filter((f) => STYLE[f.kind]).sort((a, b) => a.at[1] - b.at[1])

/** Stratul de sus: umbre, construcții, standuri, planete, copaci, roata, epava, casele din oraș. */
export function MapBuildingsDetailed() {
  const arena = fac('Nibiru Arena')
  const wheel = fac('Ferris Wheel').at
  const rides = fac('Parc de distracții').at
  return (
    <g>
      {/* umbrele, cu lumina din stânga-sus */}
      <g fill="#000" fillOpacity=".42">
        {RAISED.map((f, i) => (
          <polygon key={i} points={pts(shift(f.poly, STYLE[f.kind].z * 0.55, STYLE[f.kind].z * 0.3))} />
        ))}
        {HOUSES.map((h, i) => (
          <polygon key={i} points={pts(shift(h, 4, 2.5))} />
        ))}
        {STALLS.map((v, i) => (
          <rect key={i} x={v.x - 5.5 + 2.7} y={v.y - 4 + 1.5} width="11" height="8" rx="1.5" />
        ))}
        {TREES.map(([x, y, r], i) => (
          <ellipse key={i} cx={x + r * 0.5} cy={y + r * 0.6} rx={r} ry={r * 0.5} />
        ))}
        {SPHERES.map(([x, y, r], i) => (
          <ellipse key={i} cx={x + r * 0.55} cy={y + r * 0.7} rx={r} ry={r * 0.42} />
        ))}
      </g>
      {/* casele din Costinești */}
      {HOUSES.map((h, i) => (
        <Roof key={i} poly={h} z={5} top="#2a2833" side="#18171d" />
      ))}
      {/* epava Evangelia */}
      {WRECK.map((w, i) => (
        <g key={i}>
          <polygon points={pts(w)} fill="#5a3324" stroke="#8a4a2c" strokeWidth="2.5" />
          <polygon points={pts(w)} fill="none" stroke="#2a160f" strokeWidth="1" strokeDasharray="6 5" transform={`translate(0 -3)`} />
        </g>
      ))}
      {/* copacii */}
      {TREES.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill="#1f4a30" />
          <circle cx={x - r * 0.28} cy={y - r * 0.3} r={r * 0.55} fill="#2f6a44" />
        </g>
      ))}
      {/* zidul Arenei: o margine joasă în jurul terenului */}
      <polygon points={pts(arena.poly)} fill="none" stroke="#5a3a56" strokeWidth="5" strokeLinejoin="round" />
      <polygon points={pts(shift(arena.poly, 0, -4))} fill="none" stroke={C.pink} strokeOpacity=".35" strokeWidth="1.5" strokeLinejoin="round" />
      {/* construcțiile, de la nord la sud ca să se acopere corect */}
      {RAISED.filter((f) => f.kind !== 'arena').map((f, i) => {
        const s = STYLE[f.kind]
        const [x, y] = f.at
        return (
          <Roof key={i} poly={f.poly} z={s.z} top={s.top} side={f.kind === 'scena' ? 'url(#nm-led)' : s.side}>
            {f.kind === 'medical' && <path d={`M${x - 2} ${y - s.z - 7}h4v5h5v4h-5v5h-4v-5h-5v-4h5z`} fill="#e5484d" />}
            {f.kind === 'wc' && (
              <text x={x} y={y - s.z + 3.5} textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff" fontFamily="Helvetica Neue, Helvetica, Arial, sans-serif">
                WC
              </text>
            )}
            {f.kind === 'info' && (
              <text x={x} y={y - s.z + 3} textAnchor="middle" fontSize="8" fontWeight="800" fill="#000" fontFamily="Helvetica Neue, Helvetica, Arial, sans-serif">
                i
              </text>
            )}
            {f.kind === 'scena' && <polygon points={pts(shift(f.poly, 0, -s.z))} fill="none" stroke={C.pink} strokeOpacity=".7" strokeWidth="1.5" />}
            {f.kind === 'hype' &&
              [0, 1, 2, 3, 4, 5].map((k) => (
                <rect key={k} x={x - 40 + k * 14} y={y - s.z - 6 + (k % 2) * 8} width="9" height="9" fill={C.pink} fillOpacity=".55" />
              ))}
            {f.kind === 'lidl' && <circle cx={x} cy={y - s.z} r="8" fill={C.blue} fillOpacity=".8" />}
            {f.kind === 'vip' && <polygon points={pts(shift(f.poly, 0, -s.z))} fill="none" stroke="#e9c46a" strokeWidth="1.5" strokeDasharray="3 2" />}
          </Roof>
        )
      })}
      {/* standurile de pe hartă (pozițiile noastre, aliniate pe realitate) */}
      {STALLS.map((v, i) => (
        <g key={i}>
          <rect x={v.x - 5.5} y={v.y - 4} width="11" height="8" fill={CAT_COLOR[v.cat]} />
          <rect x={v.x - 5.5} y={v.y - 9} width="11" height="8" rx="1.5" fill={C.top} />
        </g>
      ))}
      {/* planetele din Muzeul Planetelor */}
      {SPHERES.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={`url(#nm-s${i})`} />
      ))}
      <ellipse cx="912" cy="748" rx="31" ry="8" fill="none" stroke="#d9cfc0" strokeWidth="2.5" transform="rotate(-14 912 748)" />
      {/* roata panoramică, la poziția ei reală */}
      <g stroke={C.pink} fill="none">
        <path d={`M${wheel[0]} ${wheel[1] - 4}L${wheel[0] - 13} ${wheel[1] + 28}M${wheel[0]} ${wheel[1] - 4}L${wheel[0] + 13} ${wheel[1] + 28}`} strokeWidth="2.5" stroke="#8d88a0" />
        <circle cx={wheel[0]} cy={wheel[1] - 6} r="26" strokeWidth="2.5" />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          const [cx, cy] = [wheel[0] + Math.cos(a) * 26, wheel[1] - 6 + Math.sin(a) * 26]
          return (
            <g key={i}>
              <line x1={wheel[0]} y1={wheel[1] - 6} x2={cx} y2={cy} strokeWidth="1" strokeOpacity=".6" />
              <circle cx={cx} cy={cy} r="3" fill={C.pink} stroke="none" />
            </g>
          )
        })}
      </g>
      {/* caruselul din Parcul de distracții */}
      <path d={`M${rides[0] - 14} ${rides[1]}L${rides[0]} ${rides[1] - 20}L${rides[0] + 14} ${rides[1]}Z`} fill="#f4dbe8" fillOpacity=".85" />
      <rect x={rides[0] - 12} y={rides[1]} width="24" height="9" fill="#e58abb" fillOpacity=".85" />
      {/* intrările din OpenStreetMap */}
      {ENTRANCES.map((e, i) => (
        <g key={i}>
          <path d={`M${e.at[0]} ${e.at[1] + 12}c-9 -11 -14 -17 -14 -24a14 14 0 0 1 28 0c0 7 -5 13 -14 24z`} fill={C.pink} stroke="#000" strokeWidth="1.5" />
          <path d={`M${e.at[0] - 6} ${e.at[1] - 12}h10m-4 -4l4 4l-4 4`} fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

/** Etichetele: zonele, construcțiile mari, facilitățile și împrejurimile. În aplicație, zonele au etichetele lor, cu starea. */
export function MapLabelsDetailed({ small = true, zones = true }: { small?: boolean; zones?: boolean }) {
  const zoneLabels = AREAS.filter((a) => !a.id.startsWith('gate')).map((a) => [a.short.toUpperCase(), a.x + a.w / 2, a.y + a.h / 2] as const)
  const facLabels: [string, Pt][] = [
    ['SCENA 01', fac('Scena 01').at],
    ['SCENA 02', fac('Scena 02').at],
    ['ULTRA VIP', fac('Ultra VIP').at],
    ['THE FOOL', fac('The Fool').at],
    ['SPACE THEATER', fac('Nibiru Space Theater').at],
    ['MINA', fac('Mina Square').at],
    ['BEER GARDEN', fac('Beer Garden').at],
    ['CORT MEDICAL', fac('Cort Medical').at],
    ['POARTA ACCES 1', fac('Poarta Acces 1').at],
    ['POARTA ACCES 2', fac('Poarta Acces 2').at],
    ['HELP DESK', fac('Help Desk').at],
    ['ROATA', fac('Ferris Wheel').at],
    ['ROLLER RINK', fac('Energy Games Roller Rink').at],
  ]
  const named = ROADS.filter((r) => r.name)
    .map((r) => {
      // eticheta pe cel mai lung segment al străzii, rotită de-a lungul lui
      let best = 0
      let at = 1
      r.pts.forEach((p, i) => {
        if (!i) return
        const d = Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1])
        if (d > best) [best, at] = [d, i]
      })
      const [a, b] = [r.pts[at - 1], r.pts[at]]
      let ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
      if (ang > 90) ang -= 180
      if (ang < -90) ang += 180
      return { name: r.name, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, ang, len: best }
    })
    .filter((s, i, all) => s.len > 120 && all.findIndex((o) => o.name === s.name) === i)
  const outside: [string, Pt, number?][] = [
    ['MAREA NEAGRĂ', [2900, 500], -72],
    ['PLAJA COSTINEȘTI', centroid(BEACHES[0]), -72],
    ['EPAVA EVANGELIA', [WRECK[0][0][0] + 60, WRECK[0][0][1] - 40]],
    ['DIGUL', centroid(PIER[0])],
    ['CAMPING', centroid(CAMPING[0])],
    ['COSTINEȘTI', [1250, 1450]],
    ['CALEA FERATĂ', [650, 500], -86],
    ['CAZEMATĂ', centroid(RUINS[0])],
  ]
  return (
    <g fontFamily="Helvetica Neue, Helvetica, Arial, sans-serif" fontWeight="700" textAnchor="middle">
      <g fill="#fff" fillOpacity=".25" fontSize="15" letterSpacing="3">
        {outside.map(([t, [x, y], r], i) => (
          <text key={i} x={x} y={y} transform={r ? `rotate(${r} ${x} ${y})` : undefined}>
            {t}
          </text>
        ))}
        {named.map((s, i) => (
          <text key={i} x={s.x} y={s.y + 4} fontSize="10" letterSpacing="1.5" fillOpacity=".7" transform={`rotate(${s.ang} ${s.x} ${s.y})`}>
            {s.name.toUpperCase()}
          </text>
        ))}
      </g>
      {zones && (
      <g fontSize="12" letterSpacing="1.4">
        {zoneLabels.map(([t, x, y], i) => (
          <text key={i} x={x} y={y} fill="#fff" fillOpacity=".86" stroke="#000" strokeOpacity=".75" strokeWidth="3.5" paintOrder="stroke">
            {t}
          </text>
        ))}
      </g>
      )}
      {small && (
        <g className="fac-labels" fontSize="8" letterSpacing=".8">
          {facLabels.map(([t, [x, y]], i) => (
            <text key={i} x={x} y={y + 16} fill={C.blue} fillOpacity=".9" stroke="#000" strokeOpacity=".8" strokeWidth="3" paintOrder="stroke">
              {t}
            </text>
          ))}
        </g>
      )}
    </g>
  )
}
