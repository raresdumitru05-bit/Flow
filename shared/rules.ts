import type { AlertFacts, Offer, Option, RedirectPlan, Status, Trend, Vibe, ZoneId } from './types'

// Praguri DEMO, procente dintr-o capacitate simulată. Nu sunt limite reale ale stațiunii.
export const THRESHOLDS = { aglomerat: 60, foarte: 85 }

export const STATUS_LABEL: Record<Status, string> = {
  liber: 'Liber',
  aglomerat: 'Aglomerat',
  foarte: 'Foarte aglomerat',
}

/** Nivelurile Fruin pentru zone de mers (P2): limita de sus a fiecărui nivel, în oameni pe m². Doar afișare: pragurile FLOW
 *  rămân procentele de mai sus. */
const FRUIN: [string, number][] = [
  ['A', 0.31],
  ['B', 0.43],
  ['C', 0.72],
  ['D', 1.08],
  ['E', 2.17],
]
export const fruinOf = (perM2: number) => FRUIN.find(([, max]) => perM2 < max)?.[0] ?? 'F'

export const statusOf = (density: number): Status =>
  density >= THRESHOLDS.foarte ? 'foarte' : density >= THRESHOLDS.aglomerat ? 'aglomerat' : 'liber'

/** Starea pe care o publică FLOW: urcă imediat la prag, dar coboară abia cu `margin` puncte sub el, ca să nu pâlpâie
 *  (și ca oamenii să nu fie trimiși înapoi într-o zonă care abia s-a eliberat). Cu margin 0 este exact `statusOf`. */
export function nextStatus(prev: Status, density: number, margin: number): Status {
  const raw = statusOf(density)
  const rank = { liber: 0, aglomerat: 1, foarte: 2 }
  if (rank[raw] >= rank[prev]) return raw
  let s = prev
  if (s === 'foarte' && density < THRESHOLDS.foarte - margin) s = 'aglomerat'
  if (s === 'aglomerat' && density < THRESHOLDS.aglomerat - margin) s = 'liber'
  return s
}

/** Puncte procentuale pe minut simulat, din ultimele două intervale. */
export function slopeOf(history: number[]): number {
  const n = history.length
  return n < 3 ? 0 : (history[n - 1] - history[n - 3]) / 2
}

export const trendOf = (history: number[]): Trend => {
  const s = slopeOf(history)
  return s > 0.4 ? 'up' : s < -0.4 ? 'down' : 'flat'
}

/** Extrapolare liniară la 10 minute simulate. */
export function forecast10(history: number[]): number {
  if (!history.length) return 0
  const next = history[history.length - 1] + slopeOf(history) * 10
  return Math.max(0, Math.min(100, Math.round(next)))
}

/** O opțiune este eligibilă doar într-o zonă „Liber”, alta decât cea de care îndepărtăm publicul. */
export function eligibleOptions(options: Option[], status: Record<ZoneId, Status>, exclude: ZoneId): Option[] {
  return options.filter((o) => o.zoneId !== exclude && status[o.zoneId] === 'liber')
}

export const pickByRules = (vibe: Vibe, eligible: Option[]): Option | undefined =>
  eligible.find((o) => o.vibes.includes(vibe))

export const ruleExplanation = (o: Option, zoneName: string, walkMin: number): string =>
  `${o.name}: ${o.genre}. La ${zoneName}, zonă liberă acum, la ${walkMin} min de mers.`

export function dealGate(input: {
  offer: Offer['status']
  standStatus: Status
  myZoneStatus: Status
  emergency: boolean
}): { ok: boolean; reason: string | null } {
  if (input.emergency) return { ok: false, reason: 'Ofertele sunt suspendate.' }
  if (input.myZoneStatus === 'foarte')
    return { ok: false, reason: 'Ești într-o zonă foarte aglomerată. Aici nu afișăm oferte.' }
  if (input.offer === 'paused_auto' || (input.offer === 'active' && input.standStatus !== 'liber'))
    return { ok: false, reason: 'Oferta s-a oprit: zona standului s-a aglomerat.' }
  if (input.offer === 'off') return { ok: false, reason: 'Nicio ofertă activă acum.' }
  return { ok: true, reason: null }
}

/** Dozarea alertelor (O4). Ipoteze: din cei anunțați urmează sugestia 25% (S1/S2 sugerează 20–35%), iar zona trebuie
 *  să coboare sub pragul „Foarte aglomerat” (echipa a ales 85% pe 8.12; 60% înseamnă să anunți aproape pe toți). */
export const REDIRECT = { followRate: 0.25, target: THRESHOLDS.foarte, zones: 3 }

/** Câți oameni trebuie să plece dintr-o zonă și câtor le trimitem sugestia. Aceeași regulă în demo-ul live și în simularea pe zile. */
export function planRedirect<K>(input: {
  cap: number
  /** Oamenii estimați acum și prognoza la orizontul de predicție, tot în oameni. Contează cea mai mare dintre ele. */
  now: number
  forecast: number
  /** Ținta, în % din capacitate: zona trebuie să ajungă sub ea. */
  target: number
  followRate: number
  /** Câți din zonă pot primi sugestia (au aplicația). */
  reachable: number
  /** Zonele libere spre care se poate merge: locul liber (oameni) și distanța, ca să le alegem pe cele mai apropiate. */
  free: { id: K; room: number; dist: number }[]
}): RedirectPlan<K> {
  const over = Math.max(input.now, input.forecast) - (input.cap * input.target) / 100
  const move = over >= 0 ? Math.floor(over) + 1 : 0
  const near = input.free
    .filter((z) => z.room > 0)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, REDIRECT.zones)
  const room = near.reduce((t, z) => t + z.room, 0)
  if (!move) return { move, notify: 0, capped: null, split: [] }
  const want = Math.ceil(move / input.followRate)
  const byRoom = Math.floor(room / input.followRate) // cei care urmează nu trebuie să umple zonele libere
  const notify = Math.max(0, Math.min(want, Math.floor(input.reachable), byRoom))
  return {
    move,
    notify,
    capped: notify >= want ? null : input.reachable <= byRoom ? 'aplicatie' : 'loc',
    split: notify ? near.map((z) => ({ id: z.id, share: z.room / room })) : [],
  }
}

const nfRo = new Intl.NumberFormat('ro-RO')
/** Un număr de oameni rotunjit cât să nu pară mai precis decât e. */
export const approx = (v: number) => nfRo.format(v >= 1000 ? Math.round(v / 100) * 100 : v >= 100 ? Math.round(v / 10) * 10 : Math.round(v))

/** Planul unei alerte, pe înțelesul operatorului. */
export function redirectSummary<K>(p: RedirectPlan<K>, nameOf: (id: K) => string, target: number): string {
  if (!p.move) return `Prognoza e sub ${target}%: nu trimitem sugestii.`
  if (!p.notify)
    return p.capped === 'aplicatie'
      ? `~${approx(p.move)} de redirecționat, dar nimeni din zonă nu are aplicația.`
      : `~${approx(p.move)} de redirecționat, dar nu e nicio zonă liberă în apropiere: nu trimitem sugestii.`
  // o zonă cu foarte puțin loc poate primi sub 0,5% din sugestii: nu o mai afișăm ca „0%”
  const split = p.split
    .filter((z) => Math.round(z.share * 100) > 0)
    .map((z) => `${nameOf(z.id)} ${Math.round(z.share * 100)}%`)
    .join(', ')
  const why = { aplicatie: ' Atât se poate: prea puțini au aplicația în zonă.', loc: ' Atât se poate: e puțin loc liber în zonele din jur.' }
  return `~${approx(p.move)} de redirecționat → sugestie trimisă la ~${approx(p.notify)}, împărțită: ${split}.${p.capped ? why[p.capped] : ''}`
}

/** Rezumatul pe reguli: aceleași cifre pe care le primește și AI-ul. */
export const trendSummary = (f: AlertFacts, zoneName: string): string =>
  `Fluxul spre ${zoneName} crește cu ${f.slope} pp/min: ${f.density}% acum, estimare ${f.forecast10}% în 10 minute. ` +
  `${f.eventName} începe la ${f.eventTime}, peste ${f.minutesToEvent} min.`
