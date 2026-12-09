import { walk } from './paths'
import type { Option, Phase, Point, RouteView, Vibe, ZoneDef, ZoneId } from './types'

// Ziua simulată: joi, 15 iulie 2027. Programul (evenimente, locații, ore) este cel publicat pe
// nibiru.net/calendar la 7 decembrie 2026. Tot restul este DEMO: densitățile, pragurile, orele
// activităților și sponsorul.
export const DAY_LABEL = 'Joi, 15 iulie 2027'

// Fundalul este harta redesenată în cod după „Harta oficială 2026” NIBIRU (src/map/NibiruMap.tsx).
// Coordonatele sunt în unitățile imaginii oficiale (2000 × 1050). Zonele sunt cercuri aproximative în
// jurul reperelor de pe hartă, nu contururi reale, iar raza lor este aleasă pentru lizibilitate.
export const MAP = {
  w: 2000,
  h: 1050,
  /** Porțiunea afișată la deschidere: stațiunea, fără legenda din stânga. */
  view: { x1: 740, y1: 170, x2: 1890, y2: 1060 },
  metersPerUnit: 0.503, // măsurat pe 8.12: harta aliniată pe OpenStreetMap (scripts/data/aliniere.json)
}

// Capacitățile sunt DEMO, aceleași ca pentru zonele corespunzătoare din simularea pe zile (shared/world.ts).
export const ZONES: ZoneDef[] = [
  { id: 'arena', name: 'NIBIRU Arena', short: 'Arena', x: 1345, y: 860, r: 95, cap: 26_000, m2: 17_496, labelDir: 'center' },
  { id: 'beraria', name: 'Berăria NIBIRU', short: 'Berăria', x: 925, y: 385, r: 62, cap: 3_000, m2: 5_994, labelDir: 'bottom' },
  { id: 'center', name: 'Center Stage', short: 'Center Stage', x: 1690, y: 345, r: 78, cap: 10_000, m2: 11_304, labelDir: 'bottom' },
  { id: 'parc', name: 'Parcul de distracții', short: 'Parc distracții', x: 1075, y: 282, r: 66, cap: 4_500, m2: 9_243, labelDir: 'right' },
  { id: 'planete', name: 'Muzeul Planetelor', short: 'Muzeul Planetelor', x: 1085, y: 640, r: 115, cap: 14_000, m2: 79_200, labelDir: 'center' },
  { id: 'partners', name: 'Zona Partenerilor', short: 'Parteneri', x: 1118, y: 432, r: 52, cap: 9_000, m2: 11_124, labelDir: 'right' },
  { id: 'gate', name: 'Acces rapid', short: 'Acces', x: 1762, y: 930, r: 34, cap: 2_500, m2: 5_985, labelDir: 'left' },
]

/** DEMO: ce parte din public are aplicația FLOW, ca adopția implicită din simularea pe zile. */
export const APP_SHARE = 0.4

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<ZoneId, ZoneDef>

export const START_ZONE: ZoneId = 'center'
export const HOTSPOT: ZoneId = 'center'
export const HOTSPOT_EVENT = { name: 'Irina Rimes', time: '22:00', minutes: 22 * 60 }

export const VIBES: { id: Vibe; label: string; hint: string }[] = [
  { id: 'pop', label: 'Pop & Latino', hint: 'Concerte, refrene, dans' },
  { id: 'party', label: 'Petrecere', hint: 'Muzică live la masă, manele' },
  { id: 'relax', label: 'Relax', hint: 'Ritm lent, familie' },
  { id: 'adrenalina', label: 'Adrenalină', hint: 'Atracții și senzații tari' },
]

export const OPTIONS: Option[] = [
  {
    id: 'irina',
    name: 'Irina Rimes',
    kind: 'artist',
    zoneId: 'center',
    genre: 'pop românesc',
    vibes: ['pop'],
    time: '22:00 – 23:00',
  },
  {
    id: 'iuly',
    name: 'Iuly Neamțu',
    kind: 'artist',
    zoneId: 'beraria',
    genre: 'manele, petrecere live',
    vibes: ['party'],
    time: '22:00 – 00:00',
    note: 'Bilet de la 79 lei',
  },
  {
    id: 'galaxia',
    name: 'Galaxia Festival 2027',
    kind: 'artist',
    zoneId: 'arena',
    genre: 'pop latino, reggaeton',
    vibes: ['pop', 'party'],
    time: '16:00 – 03:00',
    // site-ul anunță line-up-ul pe tot festivalul (15–18 iulie), nu pe zile
    note: 'Necesită bilet Galaxia. Line-up 15–18 iulie: Becky G, Lucenzo',
  },
  {
    id: 'roata',
    name: 'Roata Panoramică',
    kind: 'activity',
    zoneId: 'planete',
    genre: 'priveliște peste stațiune, ritm lent',
    vibes: ['relax'],
    time: 'deschis în demo',
  },
  {
    id: 'flytower',
    name: 'Fly Tower și Pendul',
    kind: 'activity',
    zoneId: 'parc',
    genre: 'atracții de adrenalină',
    vibes: ['adrenalina'],
    time: 'deschis în demo',
  },
  {
    id: 'planete',
    name: 'Muzeul Planetelor',
    kind: 'activity',
    zoneId: 'planete',
    genre: 'expoziție interactivă, liniște',
    vibes: ['relax'],
    time: 'deschis în demo',
  },
]

export const OPTION_BY_ID = Object.fromEntries(OPTIONS.map((o) => [o.id, o]))

export const SPONSOR = { name: 'ZEST Bar', title: '-20% la orice băutură', zoneId: 'partners' as ZoneId }

// Traseele merg pe aleile reale ale incintei (shared/paths.ts, din OpenStreetMap); nu sunt trasee verificate pe teren.
// Cât timp nu pleci din Center Stage și nu mergi acolo, drumul ocolește aleile din cercul lui.
export function routeBetween(from: ZoneId, to: ZoneId): RouteView | null {
  if (from === to) return null
  const [a, b, c] = [ZONE_BY_ID[from], ZONE_BY_ID[to], ZONE_BY_ID[HOTSPOT]]
  const nearHotspot = (p: Point, q: Point) => {
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
    const t = Math.max(0, Math.min(1, ((c.x - p[0]) * dx + (c.y - p[1]) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(p[0] + t * dx - c.x, p[1] + t * dy - c.y) < c.r + 10
  }
  const r = walk([a.x, a.y], [b.x, b.y], from === HOTSPOT || to === HOTSPOT ? undefined : (p, q) => (nearHotspot(p, q) ? 8 : 1))
  const points: Point[] = [[a.x, a.y], ...r.points, [b.x, b.y]]
  let len = 0
  for (let i = 1; i < points.length; i++) len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  return { from, to, points, walkMin: Math.ceil((len * MAP.metersPerUnit) / 75) } // ~75 m pe minut
}

export const PHASES: Phase[] = ['idle', 'inflow', 'redirect', 'partners_busy', 'results']

export const PHASE_INFO: Record<Phase, { clock: string; label: string }> = {
  idle: { clock: '21:30', label: 'Înainte de simulare' },
  inflow: { clock: '21:40', label: 'Publicul vine spre Center Stage' },
  redirect: { clock: '21:45', label: 'După decizia operatorului' },
  partners_busy: { clock: '21:52', label: 'Zona Partenerilor se aglomerează' },
  results: { clock: '22:05', label: 'Rezultatele scenariului' },
}

export const PUBLIC_MESSAGE =
  'Center Stage se aglomerează înainte de Irina Rimes (22:00). Dacă vrei mai mult spațiu, ai alternative libere la câteva minute de mers.'

export const EMERGENCY_MESSAGE =
  'Urmează indicațiile organizatorilor și ale personalului de pe teren. Ofertele sunt suspendate.'
