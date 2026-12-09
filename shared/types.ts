export type ZoneId = 'center' | 'arena' | 'beraria' | 'parc' | 'planete' | 'partners' | 'gate'
export type Status = 'liber' | 'aglomerat' | 'foarte'
export type Vibe = 'pop' | 'party' | 'relax' | 'adrenalina'
export type Phase = 'idle' | 'inflow' | 'redirect' | 'partners_busy' | 'results'
export type Decision = 'pending' | 'approved' | 'rejected'
export type Source = 'ai' | 'rules'
export type Trend = 'up' | 'flat' | 'down'
export type Point = [number, number]

/** O zonă pe harta oficială: centru și rază, în unitățile imaginii (2000 × 1050, y în jos). */
export interface ZoneDef {
  id: ZoneId
  name: string
  short: string
  x: number
  y: number
  r: number
  /** Capacitate DEMO în oameni, aceeași ipoteză ca pentru zona corespunzătoare din simularea pe zile. */
  cap: number
  /** Suprafața reală (m²) a zonei corespunzătoare din simularea pe zile (`AREA_M2`), doar pentru afișarea densității. */
  m2: number
  /** Unde stă eticheta față de zonă, ca etichetele să nu se suprapună. */
  labelDir: 'top' | 'bottom' | 'left' | 'right' | 'center'
}

export interface ZoneState {
  id: ZoneId
  density: number
  status: Status
  trend: Trend
  forecast10: number
}

/** Un artist sau o activitate care poate fi recomandată. */
export interface Option {
  id: string
  name: string
  kind: 'artist' | 'activity'
  zoneId: ZoneId
  genre: string
  vibes: Vibe[]
  time: string
  note?: string
}

export interface RouteView {
  from: ZoneId
  to: ZoneId
  points: Point[]
  walkMin: number
}

export interface Claim {
  code: string
  participantId: string
  claimedAt: string
  scannedAt?: string
}

export interface AlertFacts {
  zoneId: ZoneId
  density: number
  slope: number
  forecast10: number
  eventName: string
  eventTime: string
  minutesToEvent: number
}

export interface Alert {
  facts: AlertFacts
  summary: string
  source: Source
  decision: Decision
  publicMessage: string
  /** Câți oameni trebuie mutați și câtor le trimitem sugestia. Doar pentru operator; nu ajunge la participanți și nici la AI. */
  plan: RedirectPlan<ZoneId>
}

/** Planul unei alerte (O4): FLOW anunță doar câți trebuie, nu pe toată lumea. */
export interface RedirectPlan<K = number> {
  /** Câți trebuie să plece ca zona să ajungă sub țintă. */
  move: number
  /** Câtor oameni din zonă le trimitem sugestia. */
  notify: number
  /** De ce am anunțat mai puțini decât cere ținta: prea puțini cu aplicația în zonă sau prea puțin loc liber în jur. */
  capped: 'aplicatie' | 'loc' | null
  /** Zonele spre care trimitem, cu partea din cei anunțați (suma 1). */
  split: { id: K; share: number }[]
}

export interface Rec {
  vibe: Vibe
  optionId: string
  explanation: string
  source: Source
}

export interface Offer {
  status: 'off' | 'active' | 'paused_auto'
  pausedReason?: string
}

export interface Results {
  decision: Decision
  peakWith: number
  peakWithout: number
  claimed: number
  scanned: number
  followed: number
}

export interface SimEvent {
  clock: string
  text: string
}

/** Tot ce are voie să vadă un participant. Nimic neaprobat de operator nu intră aici. */
export interface PublicState {
  simulated: true
  phase: Phase
  clock: string
  zones: ZoneState[]
  me: {
    zoneId: ZoneId
    vibe: Vibe | null
    /** Cererea mea de ajutor, cu drumul spre cel mai apropiat punct de ajutor. Nu depinde de aprobarea operatorului. */
    help: { at: string; ack: boolean; point: string; route: RouteView } | null
  }
  emergency: string | null
  message: string | null
  rec: { option: Option; explanation: string; source: Source; route: RouteView } | null
  noAlternative: boolean
  deal: {
    sponsor: string
    title: string
    zoneId: ZoneId
    canClaim: boolean
    reason: string | null
    claim: Claim | null
    route: RouteView | null
  } | null
  results: Results | null
}

export interface OpsState {
  simulated: true
  phase: Phase
  clock: string
  zones: ZoneState[]
  emergency: boolean
  alert: Alert | null
  ai: 'idle' | 'pending' | 'ai' | 'rules'
  aiNote: string | null
  recs: Rec[]
  offer: Offer
  claims: Claim[]
  participants: number
  /** Cererile de ajutor active. „Locația” este zona simulată a participantului, nu poziția reală a telefonului. */
  help: { pid: string; zoneId: ZoneId; at: string; ack: boolean; point: string }[]
  results: Results | null
  log: SimEvent[]
  publicUrl: string
}
