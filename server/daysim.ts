// Simularea unei zile întregi pe agenți: fiecare persoană are o personalitate, un buget și propriile
// alegeri. Totul aici este model: rezultatele descriu ipotezele din shared/world.ts, nu NIBIRU.
import { createEstimator } from '../shared/estimator'
import { ALERT_HORIZON, HORIZONS, linear, scheduleForecast } from '../shared/forecast'
import { networkDistances, type Pt } from '../shared/paths'
import { rnd } from '../shared/rnd'
import { REDIRECT, THRESHOLDS, dealGate, nextStatus, planRedirect, statusOf } from '../shared/rules'
import { SOURCE_IDS, observe } from '../shared/sensors'
import type { RedirectPlan, Status } from '../shared/types'
import {
  ALL_SCENARIOS,
  AREAS,
  CAT_LABEL,
  COMMERCE,
  DAY,
  DAYS,
  ENTRY,
  EXIT,
  QUEUE_TOLERANCE_MIN,
  REALISM,
  STYLES,
  STYLE_LIST,
  STYLE_MEAN,
  TOILETS,
  WAIT,
  METERS_PER_UNIT,
  PERSONAS,
  SCENARIOS,
  STEPS,
  VENUES,
  clockOf,
  usableM2,
  venueWeight,
  walkSpeed,
  type Cat,
  type Scenario,
} from '../shared/world'

export interface SimConfig {
  /** Câți oameni vin într-o zi. */
  people: number
  /** Ce parte din public folosește FLOW (0–1). */
  adoption: number
  /** Reducerea unei oferte FLOW Deals (0–1). */
  discount: number
  /** De câte ori crește șansa de a cumpăra când omul are o ofertă (1 = deloc). Ipoteză, nu măsurătoare. */
  dealUplift: number
  /** Cu câte puncte sub prag trebuie să coboare o zonă ca starea publicată de FLOW să revină (0 = fără histerezis). */
  hysteresis: number
  /** După câte minute aprobă operatorul o alertă. */
  operatorDelayMin: number
  seed: number
  /** De câte ori se repetă totul cu alt hazard (seed, seed+1, …), ca să vedem cât din rezultat e întâmplare. */
  runs: number
  /** Ponderea fiecărei personalități, în ordinea din PERSONAS. */
  mix: number[]
  /** Pe ce decide FLOW: pe estimarea din senzorii simulați sau pe adevărul modelului. */
  estimator: 'adevar' | 'senzori'
  /** Cât zgomot au senzorii, față de ipotezele din shared/sensors.ts (0 = perfecți, 1 = ipotezele, 2 = de două ori mai prost). */
  sensorNoise: number
  /** Ce parte din cei anunțați de o alertă urmează sugestia (ipoteză, S1/S2: 20–35%). Folosită și la plan, și în model. */
  followRate: number
  /** Sub ce densitate (%) trebuie adusă zona unei alerte: 85 = iese din „Foarte aglomerat”, 60 = devine „Liber”. */
  redirectTarget: 60 | 85
  /** P1-1, ipoteze: ce parte din publicul headlinerului pleacă acasă în 30 de minute după final (doar în ziua cu headliner),
   *  câți metri de culoar de ieșire are fiecare poartă și ce parte din cei cărora FLOW le propune „mai stai” acceptă. */
  exitShare: number
  exitLaneM: number
  stayAccept: number
  /** P1-3: ce primesc cei cu ofertă în zilele cu FLOW: reducere (ca până acum) sau Jackpot (o șansă la un premiu de la sponsor,
   *  la preț întreg). Raportul le compară oricum pe amândouă. */
  offers: 'reducere' | 'jackpot'
  /** Ipoteze Jackpot: de câte ori crește șansa de a cumpăra, cât costă un premiu în medie (îl plătește sponsorul), câte premii pe zi. */
  jackpotUplift: number
  prizeCost: number
  prizesPerDay: number
  /** 9.12: penalizează și zonele „Aglomerat” (60–85%) pentru cei cu FLOW. Implicit nu: o zonă sub 85% nu e periculoasă, iar
   *  penalizarea ei muta oamenii de la mâncare (măsurat pe 9.12: vânzări −1,15 → −0,80% în S1, aglomerația −58 → −54%). */
  penalizeBusy: boolean
  /** 9.12: sugestiile FLOW propun un loc din aceeași categorie cu ce voia omul (mâncare → mâncare), dar într-o zonă liberă.
   *  Implicit da. Cu `false`, sugestia poate fi orice loc dintr-o zonă liberă (comportamentul de până pe 9.12). */
  sameCategory: boolean
}

export const DEFAULT_CONFIG: SimConfig = {
  people: 100_000,
  adoption: 0.4,
  discount: 0.15,
  dealUplift: 1.25,
  // oprit implicit: măsurat pe 7.12, marja 10 taie schimbările de stare cu 24–49%, dar costă ~0,5 puncte la vânzări
  hysteresis: 0,
  operatorDelayMin: 5,
  seed: 2027,
  runs: 5,
  mix: PERSONAS.map((p) => p.share),
  estimator: 'senzori',
  sensorNoise: 1,
  followRate: REDIRECT.followRate,
  redirectTarget: 85,
  exitShare: 0.6,
  exitLaneM: 4,
  stayAccept: 0.3,
  offers: 'reducere',
  jackpotUplift: 1.15,
  prizeCost: 5,
  prizesPerDay: 20_000, // aleasă de echipă pe 8.12 după măsurare: cu 2.000, premiile se terminau până la 17:00
  penalizeBusy: false, // aleasă de echipă pe 9.12 (variantele A + B)
  sameCategory: true,
}

const clamp = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback

/** Configurația vine din browser: o aducem în limite sigure. */
export function clampConfig(raw: Partial<SimConfig> | undefined): SimConfig {
  const d = DEFAULT_CONFIG
  const mix = PERSONAS.map((_, i) => clamp(raw?.mix?.[i], 0, 1, d.mix[i]))
  return {
    people: Math.round(clamp(raw?.people, 1_000, 150_000, d.people)),
    adoption: clamp(raw?.adoption, 0, 1, d.adoption),
    discount: clamp(raw?.discount, 0, 0.5, d.discount),
    dealUplift: clamp(raw?.dealUplift, 1, 2, d.dealUplift),
    hysteresis: Math.round(clamp(raw?.hysteresis, 0, 20, d.hysteresis)),
    operatorDelayMin: Math.round(clamp(raw?.operatorDelayMin, 0, 30, d.operatorDelayMin)),
    seed: Math.round(clamp(raw?.seed, 1, 999_999, d.seed)),
    runs: Math.round(clamp(raw?.runs, 1, 10, d.runs)),
    mix: mix.some((m) => m > 0) ? mix : d.mix,
    estimator: raw?.estimator === 'adevar' || raw?.estimator === 'senzori' ? raw.estimator : d.estimator,
    sensorNoise: clamp(raw?.sensorNoise, 0, 2, d.sensorNoise),
    followRate: clamp(raw?.followRate, 0.2, 0.35, d.followRate),
    redirectTarget: raw?.redirectTarget === 60 || raw?.redirectTarget === 85 ? raw.redirectTarget : d.redirectTarget,
    exitShare: clamp(raw?.exitShare, 0, 1, d.exitShare),
    exitLaneM: clamp(raw?.exitLaneM, 1, 20, d.exitLaneM),
    stayAccept: clamp(raw?.stayAccept, 0.2, 0.4, d.stayAccept),
    offers: raw?.offers === 'reducere' || raw?.offers === 'jackpot' ? raw.offers : d.offers,
    jackpotUplift: clamp(raw?.jackpotUplift, 1, 2, d.jackpotUplift),
    prizeCost: clamp(raw?.prizeCost, 0, 50, d.prizeCost),
    prizesPerDay: Math.round(clamp(raw?.prizesPerDay, 0, 20_000, d.prizesPerDay)),
    penalizeBusy: typeof raw?.penalizeBusy === 'boolean' ? raw.penalizeBusy : d.penalizeBusy,
    sameCategory: typeof raw?.sameCategory === 'boolean' ? raw.sameCategory : d.sameCategory,
  }
}

export interface DayResult {
  scenario: { id: string; title: string; date: string; about: string }
  flow: boolean
  deals: boolean
  /** Ofertele zilei sunt Jackpot (premii de la sponsor), nu reduceri. */
  jackpot: boolean
  /** Doar în zilele cu Jackpot: premiile date până la sfârșitul fiecărui pas. */
  prizeSeries?: number[]
  people: number
  /** Oameni în fiecare zonă, la fiecare pas de 5 minute: [pas][zonă]. */
  areaSeries: number[][]
  /** Locurile cu ofertă activă la fiecare pas (gol în zilele fără oferte). */
  dealsAt: number[][]
  /** Vânzări încasate și vânzări pierdute, cumulate până la fiecare pas. */
  revenueSeries: number[]
  lostSeries: number[]
  kpi: {
    peakPresent: number
    revenue: number
    gross: number
    transactions: number
    lostSales: number
    lostValue: number
    wastedTrips: number
    crowdedPersonMin: number
    /** De câte ori a trecut o zonă de 85% pe adevăr, după cel puțin 30 de minute sub prag. */
    crossings: number
    avgWalkM: number
    dealsRedeemed: number
    discountCost: number
    /** Jackpot: premii date și costul lor (plătit de sponsor, nu scade din vânzări). */
    prizes: number
    prizeCost: number
    alerts: number
  }
  areas: { id: string; name: string; cap: number; peak: number; peakAt: string; minAglomerat: number; minFoarte: number }[]
  byCat: { cat: Cat; label: string; visits: number; revenue: number; transactions: number; lost: number }[]
  venues: { id: number; visits: number; revenue: number; transactions: number; lost: number }[]
  byPersona: { id: string; name: string; people: number; revenue: number; avgSpend: number }[]
  events: { name: string; venue: string; time: string; peak: number }[]
  /** Alertele aprobate: pasul de la care recomandarea e publică și cât rămâne activă. */
  alerts: {
    step: number
    until: number
    at: string
    area: string
    areaIndex: number
    /** Câți trebuie mutați și câtor le-am trimis sugestia (zonele din `split` sunt indici în AREAS). */
    plan: RedirectPlan
    /** Câți au primit-o de fapt (cel mult `plan.notify`) și câți au urmat-o. */
    notified: number
    followers: number
    /** Zona a fost sub țintă la orizontul prognozei (15 minute), pe adevăr; null când nu era nimic de mutat sau ziua s-a terminat. */
    reached: boolean | null
    /** În câte minute trece zona de 85% după prognoza liniară, la aprobare (0 = e deja peste; null = nu mai trece în orizontul prognozei, 15 minute). */
    etaMin: number | null
  }[]
  /** Doar în zilele cu FLOW: dozarea alertelor, adunată pe zi. */
  dosing?: Dosing
  /** Doar în zilele cu FLOW care decid pe senzori: ce a estimat FLOW și cât de bine. */
  est?: {
    /** [pas][zonă] = [estimare, minim, maxim, sursele ca biți în ordinea SOURCE_IDS], pe aceiași pași ca areaSeries. */
    series: number[][][]
    precision: Precision
  }
  /** Doar în zilele fără FLOW: cât de devreme ar fi avertizat fiecare regulă de alertă și cât greșește prognoza (P0-3). */
  forecast?: ForecastScore
  /** Ieșirea pe cele două porți (P1-1), măsurată în fiecare zi. */
  exit: ExitResult
  /** Doar în zilele cu FLOW: minutele de așteptare estimate la standurile de mâncare și cafenele (P1-2), la sfârșitul fiecărui pas.
   *  `venues` = id-urile standurilor, `series` = [pas][stand], în aceeași ordine. Doar afișare: nimeni nu decide pe ele. */
  waits?: { venues: number[]; series: number[][] }
  /** 10.12, doar cu `REALISM` (shared/world.ts): intrarea cu coadă, cozile de la standuri, toaletele și densitatea în oameni/m². */
  realism?: RealismResult
  /** 10.12, doar cu `STYLES`: pe stil de decizie (campus-sim), câți oameni, cât au cheltuit, câți au renunțat la coadă și cât au așteptat. */
  byStyle?: { id: string; name: string; people: number; avgSpend: number; balked: number; avgWaitMin: number }[]
}

export interface RealismResult {
  /** Coada la intrare: benzi pe poartă, câți trec pe pas, cât au așteptat, coada pe pași ([pas][poartă]), minutele cu stațiunea la 90%. */
  entry: { lanesPerGate: number; perStep: number; entered: number; neverIn: number; avgWaitMin: number; maxWaitMin: number; peakQueue: number; queue: number[][]; fullMin: number }
  /** Cozile de la standuri: câți au stat la coadă, câți au renunțat văzând-o, așteptarea medie și oameni × minute la coadă. */
  venues: { joined: number; balked: number; avgWaitMin: number; queuePersonMin: number }
  toilets: { units: number; trips: number; avgWaitMin: number; maxWaitMin: number; peakQueue: number }
  /** Pe zonă: suprafața utilă, densitatea maximă (oameni/m²) și minutele peste 4 oameni/m². */
  density: { id: string; usableM2: number; peakPerM2: number; minCritic: number }[]
}

export interface ExitResult {
  /** Câți oameni scoate o poartă pe minut (ipoteză: culoarul × debitul Fruin). */
  capPerMin: number
  /** Coada la fiecare poartă, în oameni, la sfârșitul fiecărui pas: [pas][poartă], ca areaSeries, apoi după închiderea de la 03:00 până se golește. */
  queue: number[][]
  peakQueue: number
  peakWaitMin: number
  /** Oameni × minute petrecute la coadă la ieșire, pe toată ziua. */
  queuePersonMin: number
  /** Ora la care trece pe poartă ultimul om, după închidere. */
  clearedAt: string
  /** Doar în ziua cu headliner: câți au plecat din cauza finalului și vânzările din ora de după el. */
  wave?: { at: string; leavers: number; salesAfter: number }
  /** FLOW: câtor oameni le-a propus „mai stai”, câți au acceptat și ce au cumpărat cât au mai stat. */
  stay: { offered: number; accepted: number; revenue: number }
}

export const FORECAST_RULES = [
  { id: 'regula10', label: 'Regula veche: peste 70% și prognoza la 10 min' },
  { id: 'liniar20', label: 'Liniar la 20 min (prima variantă P0-3)' },
  { id: 'liniar15', label: 'Liniar la 15 min (folosită)' },
  { id: 'program15', label: 'Pe program la 15 min' },
] as const

export interface ForecastScore {
  /** De câte ori a trecut o zonă de 85% pe adevăr, după cel puțin 30 de minute sub prag. */
  crossings: number
  /** Pe regulă, în ordinea FORECAST_RULES: avansul mediu (min) dintre alertă și trecere, trecerile fără alertă în cele 30 de minute
   *  dinainte, alertele după care zona n-a fost peste 85% în 30 de minute și toate alertele. */
  rules: { lead: number; missed: number; falseAlerts: number; alerts: number }[]
  /** Eroarea medie a prognozei (%), la 15, 30 și 60 de minute, pe perechile în care zona are cel puțin 10% din capacitate. */
  mape: { linear: number[]; program: number[] }
  /** Banda „Următoarea oră” după fiecare prognoză: din zonele arătate ca trecând de 85% în ora următoare, câte % au trecut;
   *  din treceri, câte % au fost arătate cu 30–60 de minute înainte; cu cât a greșit ora estimată (mediana, minute). */
  band: Record<'linear' | 'program', { right: number; early: number; etaOff: number }>
}

export interface Dosing {
  /** Alerte care aveau ceva de mutat, și câte dintre ele au adus zona sub țintă în 10 minute. */
  needed: number
  reached: number
  /** Alerte la care am anunțat mai puțini decât cerea ținta (prea puțini cu aplicația sau prea puțin loc liber). */
  capped: number
  notified: number
  /** Câți au acceptat sugestia și câți au și plecat din zonă (restul n-au găsit loc: zonă plină, bilet, nimic pe gust). */
  followers: number
  moved: number
  /** Vânzările făcute de cei care au urmat o sugestie, la locul spre care au plecat. */
  pushRevenue: number
}

export interface Precision {
  /** Eroarea medie absolută a estimării, în % din adevăr, pe perechile zonă–pas în care zona are cel puțin 10% din capacitate. */
  mape: number
  /** Cât din aceleași perechi au adevărul în intervalul de 95%, în %. */
  coverage: number
  /** Alerte date pe estimare fără o alertă pe adevăr în aceeași zonă la ±10 minute, și invers. */
  falseAlerts: number
  missedAlerts: number
  /** Câte alerte ar fi dat adevărul în aceleași momente. */
  truthAlerts: number
}

const V = VENUES.length
const A = AREAS.length
const P = PERSONAS.length
const STATIC = 1_000_000 // zarurile fixe ale unui om (personalitate, sosire, buget) stau într-un interval separat
const GATES = [AREAS.findIndex((a) => a.id === 'gate_nv'), AREAS.findIndex((a) => a.id === 'gate_se')]
// 10.12 (REALISM): locurile între care se merge pe alei: standurile (0 … V−1), apoi cele două porți.
const GATE_PLACE = VENUES.length
const NET = REALISM
  ? networkDistances([...VENUES.map((v): Pt => [v.x, v.y]), ...GATES.map((g): Pt => [AREAS[g].x + AREAS[g].w / 2, AREAS[g].y + AREAS[g].h / 2])])
  : null
const USABLE = AREAS.map((a) => usableM2(a.id))
/** Peste 4 oameni/m² aglomerarea crește repede (Helbing și Mukerji, analiza Love Parade 2010): pragul „critic” din raport. */
const CRITIC_PER_M2 = 4
/** Zarurile toleranței la coadă și ale toaletelor (10.12) stau în intervalele lor. */
const QUEUE_K = 5_000_000
const S = STYLE_LIST.length
const FAN = STYLE_LIST.findIndex((x) => x.id === 'fan')
/** Fanul headlinerului apare de două ori mai des printre „Fan de concerte” (personalitatea `concert`). */
const STYLE_CDF = PERSONAS.map((who) => {
  const w = STYLE_LIST.map((_, k) => (k === FAN && who.id === 'concert' ? 2 : 1))
  const total = w.reduce((a, b) => a + b, 0)
  let acc = 0
  return w.map((x) => (acc += x / total))
})
// Regula ofertelor (shared/rules.ts), evaluată o dată pe stare: cine vede oferte și unde pot exista.
const SEES_DEALS = {} as Record<Status, boolean>
const STAND_OK = {} as Record<Status, boolean>
for (const st of ['liber', 'aglomerat', 'foarte'] as Status[]) {
  SEES_DEALS[st] = dealGate({ offer: 'active', standStatus: 'liber', myZoneStatus: st, emergency: false }).ok
  STAND_OK[st] = dealGate({ offer: 'active', standStatus: st, myZoneStatus: 'liber', emergency: false }).ok
}
const CROWD_PEN: Record<Status, number> = { liber: 0, aglomerat: 0.5, foarte: 3.5 }
/** Zarurile sugestiilor din aceeași categorie (9.12) stau în intervalul lor, peste cele ale ieșirii. */
const SAME_K = 4_000_000
const SAME_TRIES = 12
/** FLOW trimite oameni spre o zonă doar cât timp ea rămâne „Liber” (sub pragul de 60%). */
const FREE_UP_TO = 0.6
/** Zarurile notificărilor stau în intervalul lor, separat de deciziile oamenilor (k < 1.000.000) și de zarurile fixe. */
const PUSH = 2_000_000
const VENUES_BY_AREA = AREAS.map((_, a) => VENUES.filter((v) => v.area === a).map((v) => v.id))
const AREA_DIST = AREAS.map((p) => AREAS.map((q) => Math.hypot(p.x + p.w / 2 - (q.x + q.w / 2), p.y + p.h / 2 - (q.y + q.h / 2))))
const DEAL_BONUS = 1.1
const TICKET_BIAS: Record<string, number> = { concert: 1.7, party: 1.3 }
/** Câți clienți pot servi într-un pas standurile fiecărei zone (pentru casele cashless). */
const TX_CAP = AREAS.map((_, a) => VENUES.reduce((t, v) => t + (v.area === a ? COMMERCE[v.cat].rate : 0), 0))
const ALERT_MATCH = 2 // pași (10 minute) între o alertă pe estimare și aceeași alertă pe adevăr
/** Zarurile ieșirii (P1-1) stau în intervalul lor, separat de celelalte. */
const EXIT_K = 3_000_000
/** Câți pași după închidere mai urmărim coada (4 ore). */
const AFTER = 48
const WAIT_VENUES = VENUES.filter((v) => WAIT.cats.includes(v.cat)).map((v) => v.id)
/** Trecerile peste 85% pe adevăr: zona ajunge la prag după cel puțin 30 de minute sub el. */
function crossingsOf(series: number[][]): { z: number; t: number }[] {
  const out: { z: number; t: number }[] = []
  for (let z = 0; z < A; z++) {
    const lim = (AREAS[z].cap * THRESHOLDS.foarte) / 100
    for (let t = 6; t < series.length; t++) if (series[t][z] >= lim && series.slice(t - 6, t).every((r) => r[z] < lim)) out.push({ z, t })
  }
  return out
}

/** Alertele zonelor: o alertă pornește când `warn` (zona e sau va fi „Foarte aglomerat” în orizontul prognozei); operatorul
 *  o aprobă după `delay` pași; recomandarea rămâne publică 30 de minute, iar zona nu primește altă alertă 45 de minute. */
function alertMachine(delay: number) {
  const until = new Int16Array(A).fill(-1)
  const pending = new Int16Array(A).fill(-1)
  const cooldown = new Int16Array(A).fill(-1)
  /** Întoarce true la pasul în care alerta zonei este aprobată. */
  const tick = (a: number, s: number, warn: boolean) => {
    if (until[a] < s && pending[a] < 0 && s >= cooldown[a] && warn) pending[a] = s + delay
    if (pending[a] < 0 || s < pending[a]) return false
    pending[a] = -1
    until[a] = s + 6
    cooldown[a] = s + 9
    return true
  }
  return { until, tick }
}

export function runDay(scenario: Scenario, mode: { flow: boolean; deals: boolean; jackpot?: boolean }, cfg: SimConfig): DayResult {
  const jackpot = mode.flow && mode.deals && mode.jackpot === true
  const N = cfg.people
  const stepOf = (min: number) => (min - DAY.startMin) / DAY.stepMin

  // --- oamenii ---
  const persona = new Uint8Array(N)
  const state = new Uint8Array(N) // 0 = încă nu a venit, 1 = în stațiune, 2 = a plecat
  const arrive = new Int16Array(N)
  const leave = new Int16Array(N)
  const until = new Int16Array(N)
  const decisions = new Uint16Array(N)
  const budget = new Float32Array(N)
  const adopter = new Uint8Array(N)
  const ticket = new Uint8Array(N) // câte un bit pentru fiecare loc cu bilet
  const curVenue = new Int16Array(N).fill(-1)
  const curArea = new Int16Array(N)
  const px = new Float32Array(N)
  const py = new Float32Array(N)
  let walkedM = 0
  // 10.12 (REALISM): unde stă omul (indice în NET), poarta pe care intră, câte băuturi a luat de la ultima toaletă și când a fost.
  const place = new Int16Array(N)
  const entryGate = new Uint8Array(N)
  const drinks = new Uint8Array(N)
  const lastToilet = new Int16Array(N)
  // 10.12 (STYLES): stilul de decizie al fiecărui om (campus-sim) și ponderile lui, cu factorul personal 0,6–1,5.
  const style = new Uint8Array(N)
  const wDist = new Float32Array(N).fill(1)
  const wCrowd = new Float32Array(N)
  const wPrice = new Float32Array(N)
  const wNovel = new Float32Array(N)
  const noise = new Float32Array(N).fill(1)
  const patience = new Float32Array(N).fill(1)
  const speedMul = new Float32Array(N).fill(1)
  const seenBits = STYLES ? new Uint32Array(N * Math.ceil(V / 32)) : null // locurile în care a fost deja (pentru noutate)
  const WORDS = Math.ceil(V / 32)

  const ticketed = [...new Set(scenario.events.filter((e) => e.ticketShare).map((e) => e.venue))]
  const mixTotal = cfg.mix.reduce((a, b) => a + b, 0)
  for (let i = 0; i < N; i++) {
    let r = rnd(cfg.seed, i, STATIC) * mixTotal
    let p = 0
    while (p < P - 1 && r >= cfg.mix[p]) r -= cfg.mix[p++]
    persona[i] = p
    const who = PERSONAS[p]
    const bell = rnd(cfg.seed, i, STATIC + 1) + rnd(cfg.seed, i, STATIC + 2) + rnd(cfg.seed, i, STATIC + 3) - 1.5
    const at = Math.min(DAY.endMin - 60, Math.max(DAY.startMin, who.arrive + bell * 110))
    arrive[i] = Math.floor(stepOf(at))
    leave[i] = Math.min(STEPS, Math.ceil(stepOf(at + who.stay * (0.6 + 0.8 * rnd(cfg.seed, i, STATIC + 4)))))
    budget[i] = who.budget * (0.6 + 0.8 * rnd(cfg.seed, i, STATIC + 5))
    if (STYLES) {
      const r = rnd(cfg.seed, i, STATIC + 40)
      let k = 0
      while (k < S - 1 && r >= STYLE_CDF[p][k]) k++
      const st = STYLE_LIST[k]
      const jit = (j: number) => 0.6 + 0.9 * rnd(cfg.seed, i, STATIC + 41 + j)
      style[i] = k
      wDist[i] = ((st.w.time * jit(0) + st.w.walk * jit(1)) / STYLE_MEAN.dist)
      wCrowd[i] = st.w.crowd * jit(2)
      wPrice[i] = st.w.price * jit(3) - STYLE_MEAN.price
      wNovel[i] = st.w.novel * jit(4)
      noise[i] = st.noise
      patience[i] = st.patience
      // pasul fiecăruia, ca în campus-sim: între 0,8 și 1,25 din viteza liberă, plus ce adaugă stilul
      speedMul[i] = (0.8 + 0.45 * rnd(cfg.seed, i, STATIC + 46)) * st.speed
      budget[i] *= st.budget
    }
    adopter[i] = rnd(cfg.seed, i, STATIC + 6) < cfg.adoption ? 1 : 0
    ticketed.forEach((name, bit) => {
      const share = scenario.events.find((e) => e.venue === name)!.ticketShare! * (TICKET_BIAS[who.id] ?? 0.6)
      if (rnd(cfg.seed, i, STATIC + 8 + bit) < share) ticket[i] |= 1 << bit
    })
    const gk = rnd(cfg.seed, i, STATIC + 7) < 0.5 ? 0 : 1
    const g = GATES[gk]
    entryGate[i] = gk
    place[i] = GATE_PLACE + gk
    lastToilet[i] = arrive[i]
    curArea[i] = g
    px[i] = AREAS[g].x + AREAS[g].w / 2
    py[i] = AREAS[g].y + AREAS[g].h / 2
  }

  // --- locurile ---
  const vCat = VENUES.map((v) => v.cat)
  const vArea = VENUES.map((v) => v.area)
  const ticketBit = VENUES.map((v) => ticketed.indexOf(v.name)) // -1 = acces liber
  const evByVenue = VENUES.map((v) => scenario.events.filter((e) => e.venue === v.name))
  const pullAt = (v: number, min: number) => {
    let best = 0
    for (const e of evByVenue[v]) {
      if (min >= e.start && min < e.end) best = Math.max(best, e.pull)
      else if (min >= e.start - 30 && min < e.start) best = Math.max(best, (e.pull * (min - (e.start - 30))) / 30)
    }
    return best
  }
  const eventEndStep = (v: number, min: number) => {
    let end = -1
    for (const e of evByVenue[v]) if (min >= e.start - 30 && min < e.end) end = Math.max(end, Math.ceil(stepOf(e.end)))
    return end
  }

  const count = new Int32Array(A)
  const occ = new Int32Array(V)
  const served = new Int32Array(V)
  const servedPrev = new Int32Array(V)
  const visits = new Int32Array(V)
  const revenue = new Float64Array(V)
  const tx = new Int32Array(V)
  const lost = new Int32Array(V)
  const lostNow = new Int32Array(V) // renunțări la coadă în pasul curent
  const waitSeries: number[][] = []
  const spent = new Float64Array(P)
  const styleSpent = new Float64Array(S)
  const styleBalked = new Int32Array(S)
  const styleWait = new Float64Array(S)
  const styleJoined = new Int32Array(S)
  const peopleByPersona = new Int32Array(P)
  for (let i = 0; i < N; i++) peopleByPersona[persona[i]]++

  const weight = Array.from({ length: P }, () => new Float64Array(V))
  const lnW = Array.from({ length: P }, () => new Float64Array(V))
  const cdf = Array.from({ length: P }, () => new Float64Array(V))
  const cdfFree = Array.from({ length: P }, () => new Float64Array(V))
  const cdfDeal = Array.from({ length: P }, () => new Float64Array(V))
  const dealOn = new Uint8Array(V)
  const full = new Uint8Array(V)
  // Dozarea: câte recomandări mai încap într-o zonă și câte oferte mai poate onora un stand în acest pas.
  const areaSlots = new Int32Array(A)
  const dealSlots = new Int32Array(V)
  const areaStatus: Status[] = new Array(A).fill('liber')
  const penalty = new Float64Array(A)
  const prevDensity = new Float64Array(A)
  const prev2Density = new Float64Array(A)
  const delay = Math.ceil(cfg.operatorDelayMin / DAY.stepMin)
  const alerting = alertMachine(delay)
  // Stratul de date: în zilele cu FLOW pe senzori, FLOW vede doar estimarea (`seen`), nu adevărul (`count`).
  // Alertele pe adevăr din aceleași momente (`shadow`) servesc doar ca măsură a preciziei; nu schimbă nimic.
  const useEst = mode.flow && cfg.estimator === 'senzori'
  // În zilele fără FLOW, estimatorul rulează doar ca să măsurăm prognoza (P0-3); nu schimbă nimic în ziua de bază.
  const estimate = cfg.estimator === 'senzori' && (useEst || !mode.flow) ? createEstimator(A) : null
  const seenHist: number[][] = []
  const shadow = useEst ? alertMachine(delay) : null
  const seen = new Int32Array(A)
  const prevTruth = new Float64Array(A)
  const prev2Truth = new Float64Array(A)
  const txZone = new Float64Array(A)
  const estSeries: number[][][] = []
  const truthAlerts: { step: number; areaIndex: number }[] = []
  let errSum = 0
  let pairs = 0
  let inside = 0
  // Dozarea alertelor (O4): zona spre care a plecat fiecare om care a urmat o sugestie (+1; 0 = niciuna).
  const redirect = new Int8Array(N)
  const forecastNow = new Float64Array(A)
  const etaNow: (number | null)[] = new Array(A).fill(null)
  const approvedNow: number[] = []
  let pushRevenue = 0
  let pushMoved = 0
  const peak = new Int32Array(A)
  const peakStep = new Int16Array(A)
  const minAglomerat = new Int32Array(A)
  const minFoarte = new Int32Array(A)
  const eventPeak = scenario.events.map(() => 0)

  const pick = (c: Float64Array, r: number) => {
    const total = c[V - 1]
    if (total <= 0) return -1
    const target = r * total
    let lo = 0
    let hi = V - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (c[mid] > target) hi = mid
      else lo = mid + 1
    }
    return lo
  }
  /** Un loc din zona dată, după gusturile personalității. */
  const pickIn = (p: number, zone: number, r: number) => {
    const ids = VENUES_BY_AREA[zone]
    let x = 0
    const w = (v: number) => (full[v] ? 0 : weight[p][v]) // fără standuri pline, ca restul sugestiilor FLOW (R5, design/p0-3-reparatii.md)
    for (const v of ids) x += w(v)
    x *= r
    for (const v of ids) if ((x -= w(v)) < 0) return v
    return -1
  }

  const areaSeries: number[][] = []
  const dealsAt: number[][] = []
  const revenueSeries: number[] = []
  const lostSeries: number[] = []
  let revenueSoFar = 0
  let lostSoFar = 0
  const alerts: DayResult['alerts'] = []
  let present = 0
  let peakPresent = 0
  let gross = 0
  let lostValue = 0
  let wasted = 0
  let crowdedPersonMin = 0
  let dealsRedeemed = 0
  let discountCost = 0
  let prizes = 0
  const prizeSeries: number[] = []
  const candidates = new Int16Array(8)

  // --- ieșirea (P1-1): fiecare om care pleacă merge la o poartă; coada se socotește pe pas și nu schimbă nimic altceva ---
  const waveEv = scenario.exitWave ? scenario.events.find((e) => e.name === scenario.exitWave!.event)! : null
  const waveVenue = waveEv ? VENUES.findIndex((v) => v.name === waveEv.venue) : -1
  const waveStep = waveEv ? Math.ceil(stepOf(waveEv.end)) : -1
  let waveLeavers = 0
  const capPerMin = cfg.exitLaneM * EXIT.flowPerM
  const capStep = capPerMin * DAY.stepMin
  const gateX = GATES.map((g) => AREAS[g].x + AREAS[g].w / 2)
  const gateY = GATES.map((g) => AREAS[g].y + AREAS[g].h / 2)
  const gateIn = GATES.map(() => new Float64Array(STEPS + AFTER + 1)) // câți ajung la poartă în fiecare pas
  const routed = GATES.map(() => new Float64Array(STEPS + AFTER + 1)) // dintre ei, câți au fost trimiși acolo de FLOW
  const queue = GATES.map(() => 0)
  const queueSeries: number[][] = []
  const stayBudget = GATES.map(() => 0)
  const stayed = new Uint8Array(N)
  let stayOffered = 0
  let stayAccepted = 0
  let stayRevenue = 0
  /** Poarta spre care pleacă omul și câți pași merge până acolo: cea mai apropiată sau, pentru cei cu FLOW, cea cu drumul plus
   *  așteptarea cele mai mici. FLOW știe coada de la porți și pe cei pe care i-a trimis deja spre fiecare poartă și n-au ajuns încă
   *  (altfel, la închidere, când pleacă toți deodată, i-ar trimite pe toți la aceeași poartă). */
  const gateOf = (i: number, s: number) => {
    const withFlow = mode.flow && adopter[i] === 1
    let best = 0
    let bestCost = Infinity
    let bestWalk = 0
    for (let k = 0; k < GATES.length; k++) {
      const walk = NET
        ? (NET[place[i]][GATE_PLACE + k] * METERS_PER_UNIT) / walkSpeed(count[curArea[i]] / USABLE[curArea[i]]) / speedMul[i]
        : (Math.hypot(px[i] - gateX[k], py[i] - gateY[k]) * METERS_PER_UNIT) / EXIT.walkMPerMin
      let ahead = 0
      if (withFlow) for (let t = s; t < Math.min(s + 6, routed[k].length); t++) ahead += routed[k][t]
      const cost = walk + (withFlow ? (queue[k] + ahead) / capPerMin : 0)
      if (cost < bestCost) {
        bestCost = cost
        best = k
        bestWalk = walk
      }
    }
    return { g: best, steps: Math.round(bestWalk / DAY.stepMin) }
  }
  const depart = (i: number, s: number) => {
    const { g, steps } = gateOf(i, s)
    const at = Math.min(s + steps, STEPS + AFTER)
    gateIn[g][at]++
    if (mode.flow && adopter[i] === 1) routed[g][at]++
  }
  /** FLOW propune „mai stai” celor cu aplicația care pleacă spre o poartă cu coadă (dozat); true dacă omul acceptă și rămâne. */
  const staysOn = (i: number, s: number) => {
    if (!mode.flow || adopter[i] !== 1 || stayed[i] || s >= STEPS - EXIT.lastStayMin / DAY.stepMin) return false
    const { g } = gateOf(i, s)
    if (stayBudget[g] <= 0) return false
    stayBudget[g]--
    stayOffered++
    if (rnd(cfg.seed, i, EXIT_K + 2) >= cfg.stayAccept) return false
    stayAccepted++
    stayed[i] = 1
    const [a, b] = EXIT.stayMin
    leave[i] = s + Math.ceil((a + (b - a) * rnd(cfg.seed, i, EXIT_K + 3)) / DAY.stepMin)
    until[i] = s // alege acum unde mai stă; ofertele FLOW din zonele libere le vede ca oricine cu aplicația
    return true
  }

  // --- 10.12 (REALISM): intrarea cu coadă, cozile care rămân la standuri, toaletele, densitatea în oameni/m² ---
  /** Minutele de mers pe `meters`: jumătate de drum cu viteza zonei de plecare, jumătate cu a celei de sosire (Weidmann). */
  const walkMin = (meters: number, from: number, to: number, i: number) =>
    (meters / 2 / walkSpeed(count[from] / USABLE[from]) + meters / 2 / walkSpeed(count[to] / USABLE[to])) / speedMul[i]
  /** STYLES: ce mai cântărește stilul omului pentru locul `v`, peste gust și drum. Aglomerația și coada le vede doar în apropiere
   *  (sub ~300 m); prețul e față de media stilurilor (economul pierde la scump, cine nu se uită la preț câștigă puțin);
   *  noutatea e un bonus pentru locurile în care n-a fost; fanul pune mai mult preț pe scenă. */
  const styleCost = (i: number, v: number, dist: number) => {
    let c = 0
    const cat = vCat[v]
    if (wCrowd[i] > 0 && dist < 600) {
      c += wCrowd[i] * Math.max(0, count[vArea[v]] / AREAS[vArea[v]].cap - 0.5) * 2
      const rate = COMMERCE[cat].rate
      if (REALISM && rate > 0) c += (wCrowd[i] * ((vq[v] / rate) * DAY.stepMin)) / 10
    }
    c += (wPrice[i] * COMMERCE[cat].price) / 60
    if (wNovel[i] > 0 && !(seenBits![i * WORDS + (v >> 5)] & (1 << (v & 31)))) c -= wNovel[i] * 0.5
    if (style[i] === FAN && cat === 'scena') c -= 0.7
    return c
  }
  const arrivals: number[][] = Array.from({ length: STEPS }, () => [])
  if (REALISM) for (let i = 0; i < N; i++) if (arrive[i] < STEPS) arrivals[arrive[i]].push(i)
  const entryQ: number[][] = GATES.map(() => [])
  const entryHead = GATES.map(() => 0)
  const entryPerStep = Math.round((ENTRY.lanesPerGate * ENTRY.perLanePerHour * DAY.stepMin) / 60)
  const siteFull = ENTRY.fullShare * AREAS.reduce((t, a) => t + a.cap, 0)
  const entrySeries: number[][] = []
  let entryWaitSum = 0
  let entryWaitMax = 0
  let entered = 0
  let leftNow = 0
  let leftPrev = Infinity
  let fullSteps = 0
  const vq = new Float64Array(V) // coada fiecărui stand, în oameni, la sfârșitul pasului
  const paid = new Float64Array(V)
  let venueWaitSum = 0
  let venueJoined = 0
  let venueQueuePersonMin = 0
  const toiletUnits = Math.round((cfg.people / 2) * (1 / TOILETS.womenPer + 1 / TOILETS.menPer + 1 / TOILETS.urinalPer))
  // pozițiile reale ale cabinelor nu le știm: presupunem că sunt puse unde sunt oamenii și că fiecare merge la cele mai libere
  // din apropiere, deci socotim o singură coadă pe toată stațiunea (vezi TOILETS în shared/world.ts)
  const toiletPerStep = [toiletUnits * (DAY.stepMin / TOILETS.useMin)]
  const tq = new Float64Array(1)
  const tJoin = new Float64Array(1)
  let toiletTrips = 0
  let toiletWaitSum = 0
  let toiletWaitMax = 0
  let toiletPeakQueue = 0
  const peakPerM2 = new Float64Array(A)
  const minCritic = new Int32Array(A)
  const toiletEvery = TOILETS.everyMin / DAY.stepMin

  for (let s = 0; s < STEPS; s++) {
    const min = DAY.startMin + s * DAY.stepMin

    // Ziua cu headliner: la final, o parte din cei de la concert pleacă acasă în următoarele 30 de minute (ipoteză).
    if (s === waveStep)
      for (let i = 0; i < N; i++)
        if (state[i] === 1 && curVenue[i] === waveVenue && rnd(cfg.seed, i, EXIT_K) < cfg.exitShare) {
          const at = s + Math.floor(rnd(cfg.seed, i, EXIT_K + 1) * 7)
          if (at < leave[i]) {
            leave[i] = at
            waveLeavers++
          }
        }
    // Câți ar trebui să mai stea ca așteptarea la fiecare poartă să rămână sub 10 minute, împărțit la rata de acceptare (ca la alerte).
    if (mode.flow)
      for (let k = 0; k < GATES.length; k++)
        stayBudget[k] = Math.ceil(Math.max(0, queue[k] - capPerMin * EXIT.maxWaitMin) / cfg.stayAccept)

    // Ce se știe la începutul pasului: starea zonelor, alertele aprobate, ofertele active.
    approvedNow.length = 0
    for (let a = 0; a < A; a++) {
      const known = useEst ? seen[a] : count[a]
      const density = (known / AREAS[a].cap) * 100
      areaStatus[a] = nextStatus(areaStatus[a], density, cfg.hysteresis) // starea publicată de FLOW; raportul folosește pragurile brute
      // prognoza liniară la 15 minute (P0-3): alerta pornește dacă zona e sau va fi „Foarte aglomerat” în orizontul ei
      forecastNow[a] = linear(density, prev2Density[a], ALERT_HORIZON)
      const slope = (density - prev2Density[a]) / 2
      const eta = slope > 0 ? Math.ceil((THRESHOLDS.foarte - density) / slope) * DAY.stepMin : Infinity
      etaNow[a] = density >= THRESHOLDS.foarte ? 0 : eta <= ALERT_HORIZON * DAY.stepMin ? eta : null // dincolo de orizont, planul nu mută pe nimeni
      if (mode.flow && alerting.tick(a, s, statusOf(Math.max(density, forecastNow[a])) === 'foarte')) approvedNow.push(a)
      if (shadow) {
        const truth = (count[a] / AREAS[a].cap) * 100
        const warn = statusOf(Math.max(truth, linear(truth, prev2Truth[a], ALERT_HORIZON))) === 'foarte'
        if (shadow.tick(a, s, warn)) truthAlerts.push({ step: s, areaIndex: a })
        prev2Truth[a] = prevTruth[a]
        prevTruth[a] = truth
      }
      // starea e vizibilă tuturor celor cu FLOW; sugestia de a pleca o primesc doar cei anunțați de o alertă (mai jos)
      penalty[a] = areaStatus[a] === 'aglomerat' && !cfg.penalizeBusy ? 0 : CROWD_PEN[areaStatus[a]]
      areaSlots[a] = Math.max(0, Math.floor(AREAS[a].cap * FREE_UP_TO) - known)
      prev2Density[a] = prevDensity[a]
      prevDensity[a] = density
    }
    for (let v = 0; v < V; v++) {
      const c = COMMERCE[vCat[v]]
      // O ofertă există doar unde zona este „Liber” și standul are loc de clienți.
      // Jackpot trece prin aceleași reguli ca reducerile și se oprește când se termină premiile zilei
      dealOn[v] =
        mode.flow && mode.deals && c.deals && STAND_OK[areaStatus[vArea[v]]] && servedPrev[v] < c.rate * 0.5 && (!jackpot || prizes < cfg.prizesPerDay) ? 1 : 0
      dealSlots[v] = dealOn[v] ? Math.floor((c.rate - servedPrev[v]) / 2) : 0 // coduri pentru jumătate din locul liber
    }
    for (let v = 0; v < V; v++) full[v] = COMMERCE[vCat[v]].rate > 0 && servedPrev[v] >= COMMERCE[vCat[v]].rate ? 1 : 0
    for (let p = 0; p < P; p++) {
      let acc = 0
      let accFree = 0
      let accDeal = 0
      for (let v = 0; v < V; v++) {
        const cat = vCat[v]
        const w = venueWeight(PERSONAS[p], VENUES[v], scenario.events, min)
        weight[p][v] = w
        lnW[p][v] = w > 0 ? Math.log(w) : -Infinity
        cdf[p][v] = acc += w
        // FLOW sugerează doar locuri din zone libere care nu sunt deja la capacitate de servire
        cdfFree[p][v] = accFree += areaStatus[vArea[v]] === 'liber' && !full[v] ? w : 0
        cdfDeal[p][v] = accDeal += dealOn[v] ? w : 0
      }
    }
    // Alertele aprobate acum (după ce știm atracția locurilor în acest pas): FLOW anunță doar câți trebuie (O4) și îi împarte pe zonele libere din apropiere.
    // Ipoteză: notificarea ajunge doar la telefoanele din zonă (geofencing pe telefon), deci serverul nu află cine e unde.
    for (const a of approvedNow) {
      const cap = AREAS[a].cap
      const known = useEst ? seen[a] : count[a]
      const plan = planRedirect({
        cap,
        now: known,
        forecast: (cap * forecastNow[a]) / 100,
        target: cfg.redirectTarget,
        followRate: cfg.followRate,
        reachable: Math.round(known * cfg.adoption), // FLOW știe câți folosesc aplicația în general, nu cine anume e în zonă
        // doar zone libere cu ceva care atrage acum (o scenă fără eveniment nu atrage pe nimeni);
        // toate personalitățile au gusturi peste 0 pentru fiecare categorie, deci prima ajunge ca verificare
        free: AREAS.map((_, b) => ({
          id: b,
          room: b !== a && areaStatus[b] === 'liber' && VENUES_BY_AREA[b].some((v) => weight[0][v] > 0) ? areaSlots[b] : 0,
          dist: AREA_DIST[a][b],
        })),
      })
      let notified = 0
      let followers = 0
      if (plan.notify > 0) {
        const pool: number[] = []
        for (let i = 0; i < N; i++) if (state[i] === 1 && adopter[i] === 1 && curArea[i] === a && redirect[i] === 0) pool.push(i)
        notified = Math.min(plan.notify, pool.length)
        for (let k = 0; k < notified; k++) {
          // exact `notified` oameni diferiți, aleși la întâmplare (amestecăm doar primele poziții)
          const j = k + Math.floor(rnd(cfg.seed ^ PUSH, s, a * 100_000 + k) * (pool.length - k))
          const i = pool[j]
          pool[j] = pool[k]
          if (rnd(cfg.seed, i, PUSH + 2 * s) >= cfg.followRate) continue
          followers++
          let r = rnd(cfg.seed, i, PUSH + 2 * s + 1)
          let z = 0
          while (z < plan.split.length - 1 && r >= plan.split[z].share) r -= plan.split[z++].share
          redirect[i] = plan.split[z].id + 1
          until[i] = s // pleacă acum, nu la următoarea lui decizie
        }
      }
      alerts.push({ step: s, until: s + 6, at: clockOf(s), area: AREAS[a].name, areaIndex: a, plan, notified, followers, reached: null, etaMin: etaNow[a] })
    }
    served.fill(0)
    lostNow.fill(0)
    const deals: number[] = []
    for (let v = 0; v < V; v++) if (dealOn[v]) deals.push(v)
    dealsAt.push(deals)

    // Intrarea (REALISM): cine sosește stă la coadă la poarta lui; fiecare poartă trece `entryPerStep` oameni pe pas.
    // Peste 90% din capacitatea stațiunii intră câți au ieșit în pasul trecut („unul iese, unul intră”).
    if (REALISM) {
      for (const i of arrivals[s]) {
        entryQ[entryGate[i]].push(i)
        state[i] = 3
      }
      let room = present >= siteFull ? leftPrev : Infinity
      if (present >= siteFull) fullSteps++
      for (let k = 0; k < GATES.length; k++) {
        const n = Math.min(entryPerStep, entryQ[k].length - entryHead[k], Math.floor(room))
        for (let t = 0; t < n; t++) {
          const i = entryQ[k][entryHead[k]++]
          state[i] = 1
          count[curArea[i]]++
          present++
          entered++
          until[i] = s + 1
          const w = (s - arrive[i]) * DAY.stepMin
          entryWaitSum += w
          entryWaitMax = Math.max(entryWaitMax, w)
        }
        room -= n
      }
      entrySeries.push(entryQ.map((q, k) => q.length - entryHead[k]))
      leftNow = 0
    }

    for (let i = 0; i < N; i++) {
      if (REALISM && (state[i] === 0 || state[i] === 3)) continue
      if (state[i] === 0) {
        if (s < arrive[i]) continue
        state[i] = 1
        count[curArea[i]]++
        present++
        until[i] = s + 1
        continue
      }
      if (state[i] !== 1) continue
      if (s >= leave[i] && !staysOn(i, s)) {
        depart(i, s)
        state[i] = 2
        count[curArea[i]]--
        if (curVenue[i] >= 0) occ[curVenue[i]]--
        present--
        leftNow++
        continue
      }
      if (until[i] > s) continue

      // --- o decizie ---
      const p = persona[i]
      const base = decisions[i]++ * 16
      const usesFlow = mode.flow && adopter[i] === 1
      const to = redirect[i] - 1 // zona primită într-o sugestie pe care a urmat-o, sau -1
      redirect[i] = 0
      // Toaleta (REALISM): după 2 băuturi sau la 3 ore de la ultima vizită, omul merge la toaleta din apropiere și stă la coadă.
      // Rămâne în zona lui, deci doar pierde timp: nu cumpără și nu se mută cât stă acolo.
      if (REALISM && to < 0 && (drinks[i] >= TOILETS.afterDrinks || s - lastToilet[i] >= toiletEvery)) {
        const z = 0
        const wait = (Math.max(0, tq[z] + tJoin[z] + 1 - toiletPerStep[z]) / toiletPerStep[z]) * DAY.stepMin
        tJoin[z]++
        toiletTrips++
        toiletWaitSum += wait
        toiletWaitMax = Math.max(toiletWaitMax, wait)
        drinks[i] = 0
        lastToilet[i] = s
        until[i] = s + Math.max(1, Math.ceil((wait + TOILETS.useMin) / DAY.stepMin))
        continue
      }
      let n = 0
      if (to >= 0) {
        // a urmat sugestia unei alerte: alege doar între locurile din zona primită (tot sugestii FLOW, k ≥ 4)
        for (let k = 0; k < 4; k++) candidates[n++] = -1
        candidates[n++] = pickIn(p, to, rnd(cfg.seed, i, base + 4))
        candidates[n++] = pickIn(p, to, rnd(cfg.seed, i, base + 5))
      } else {
        for (let k = 0; k < 4; k++) candidates[n++] = pick(cdf[p], rnd(cfg.seed, i, base + k))
        if (usesFlow) {
          // FLOW adaugă alternative din zone libere și, dacă există, oferte.
          if (cfg.sameCategory && candidates[0] >= 0) {
            // aceeași categorie cu prima alegere a omului (ce voia să facă), dintr-o zonă liberă; altfel nicio sugestie
            const want = vCat[candidates[0]]
            for (let q = 0; q < 2; q++) {
              let got = -1
              for (let t = 0; t < SAME_TRIES && got < 0; t++) {
                const v = pick(cdfFree[p], rnd(cfg.seed, i, SAME_K + base * 2 * SAME_TRIES + q * SAME_TRIES + t))
                if (v >= 0 && vCat[v] === want) got = v
              }
              candidates[n++] = got
            }
          } else {
            candidates[n++] = pick(cdfFree[p], rnd(cfg.seed, i, base + 4))
            candidates[n++] = pick(cdfFree[p], rnd(cfg.seed, i, base + 5))
          }
          if (SEES_DEALS[areaStatus[curArea[i]]])
            candidates[n++] = pick(cdfDeal[p], rnd(cfg.seed, i, base + 6))
        }
      }
      let best = -1
      let bestScore = -Infinity
      let bestDist = 0
      let bestFromFlow = false
      for (let k = 0; k < n; k++) {
        const v = candidates[k]
        if (v < 0 || v === curVenue[i]) continue
        if (ticketBit[v] >= 0 && pullAt(v, min) > 0 && !(ticket[i] & (1 << ticketBit[v]))) continue
        // O sugestie FLOW (k ≥ 4) există doar dacă zona mai are loc; o ofertă, doar dacă standul mai are coduri.
        const fromFlow = k >= 4
        if (fromFlow && vArea[v] !== curArea[i] && areaSlots[vArea[v]] <= 0) continue
        if (k === 6 && dealSlots[v] <= 0) continue
        const dx = VENUES[v].x - px[i]
        const dy = VENUES[v].y - py[i]
        const dist = NET ? NET[place[i]][v] : Math.sqrt(dx * dx + dy * dy) // REALISM: pe alei, nu în linie dreaptă
        let score = STYLES
          ? lnW[p][v] - (wDist[i] * dist) / 600 + 0.7 * noise[i] * rnd(cfg.seed, i, base + 8 + k) - styleCost(i, v, dist)
          : lnW[p][v] - dist / 600 + 0.7 * rnd(cfg.seed, i, base + 8 + k)
        if (usesFlow) score += (dealSlots[v] > 0 ? DEAL_BONUS : 0) - penalty[vArea[v]]
        if (score > bestScore) {
          bestScore = score
          best = v
          bestDist = dist
          bestFromFlow = fromFlow
        }
      }
      if (best < 0) {
        until[i] = s + 1
        continue
      }
      const meters = bestDist * METERS_PER_UNIT
      const travel = REALISM
        ? Math.ceil(walkMin(meters, curArea[i], vArea[best], i) / DAY.stepMin) // viteza scade cu densitatea (Weidmann)
        : Math.ceil(meters / 75 / DAY.stepMin) // ~75 m pe minut
      walkedM += meters
      const a = vArea[best]
      if (bestFromFlow && a !== curArea[i]) areaSlots[a]--
      // codul de ofertă se rezervă în momentul alegerii, ca standul să nu primească mai mulți oameni decât poate servi
      const withDeal = usesFlow && dealSlots[best] > 0
      if (withDeal) dealSlots[best]--
      if (a !== curArea[i] && count[a] >= AREAS[a].cap * 1.1) {
        wasted++ // zona e plină: drum făcut degeaba
        until[i] = s + Math.max(1, travel)
        continue
      }
      if (curVenue[i] >= 0) occ[curVenue[i]]--
      if (to >= 0 && a !== curArea[i]) pushMoved++ // a plecat de fapt din zona alertei
      count[curArea[i]]--
      count[a]++
      occ[best]++
      curVenue[i] = best
      curArea[i] = a
      px[i] = VENUES[best].x
      py[i] = VENUES[best].y
      place[i] = best
      visits[best]++
      if (seenBits) seenBits[i * WORDS + (best >> 5)] |= 1 << (best & 31)

      const cat = vCat[best]
      const c = COMMERCE[cat]
      const [d0, d1] = c.dwell
      let stay = Math.ceil((d0 + (d1 - d0) * rnd(cfg.seed, i, base + 7)) / DAY.stepMin)
      if (cat === 'scena') {
        const end = eventEndStep(best, min)
        if (end > s) stay = Math.min(stay + 6, end - s)
      }
      if (c.price > 0 && rnd(cfg.seed, i, base + 15) < c.buy * (withDeal ? (jackpot ? cfg.jackpotUplift : cfg.dealUplift) : 1)) {
        const price = c.price * (0.7 + 0.6 * rnd(cfg.seed, i, base + 14))
        const pay = withDeal && !jackpot ? price * (1 - cfg.discount) : price // cu Jackpot se plătește prețul întreg
        if (budget[i] >= pay) {
          // REALISM: omul vede coada (cei rămași din pașii trecuți și cei veniți acum) și renunță dacă ar aștepta peste toleranța lui.
          const waitMin = REALISM ? (Math.max(0, vq[best] + served[best] + 1 - c.rate) / c.rate) * DAY.stepMin : 0
          const joins = REALISM
            ? waitMin <= QUEUE_TOLERANCE_MIN[cat] * patience[i] * (0.5 + rnd(cfg.seed, i, QUEUE_K + decisions[i]))
            : served[best] < c.rate
          if (joins) {
            if (REALISM) {
              stay += Math.ceil(waitMin / DAY.stepMin)
              venueWaitSum += waitMin
              venueJoined++
              styleWait[style[i]] += waitMin
              styleJoined[style[i]]++
              if (TOILETS.drinkCats.includes(cat) && drinks[i] < 255) drinks[i]++
            }
            served[best]++
            budget[i] -= pay
            revenue[best] += pay
            if (to >= 0) pushRevenue += pay
            if (stayed[i]) stayRevenue += pay
            revenueSoFar += pay
            spent[p] += pay
            styleSpent[style[i]] += pay
            gross += price
            tx[best]++
            if (withDeal && !jackpot) {
              dealsRedeemed++
              discountCost += price - pay
            }
            if (withDeal && jackpot && prizes < cfg.prizesPerDay) prizes++ // după ultimul premiu, omul cumpără ca oricine
          } else {
            lost[best]++ // coadă prea mare: pleacă fără să cumpere
            styleBalked[style[i]]++
            lostNow[best]++
            lostSoFar++
            lostValue += pay
            stay = 1
          }
        }
      }
      until[i] = s + travel + stay
    }

    if (REALISM) {
      // Standurile servesc `rate` pe pas; restul rămâne la coadă. Pentru reguli (stand plin, oferte), „cât de ocupat e” = coada rămasă
      // plus cei serviți: cu coadă, standul e plin.
      for (let v = 0; v < V; v++) {
        const rate = COMMERCE[vCat[v]].rate
        if (rate <= 0) continue
        paid[v] = Math.min(rate, vq[v] + served[v]) // tranzacțiile făcute de fapt la casă în acest pas (le văd senzorii)
        vq[v] = Math.max(0, vq[v] + served[v] - rate)
        venueQueuePersonMin += vq[v] * DAY.stepMin
        servedPrev[v] = Math.round(vq[v]) + Math.min(served[v], rate)
      }
      for (let k = 0; k < tq.length; k++) {
        tq[k] = Math.max(0, tq[k] + tJoin[k] - toiletPerStep[k])
        toiletPeakQueue = Math.max(toiletPeakQueue, tq[k])
      }
      tJoin.fill(0)
      leftPrev = leftNow
      for (let a = 0; a < A; a++) {
        const d = count[a] / USABLE[a]
        if (d > peakPerM2[a]) peakPerM2[a] = d
        if (d > CRITIC_PER_M2) minCritic[a] += DAY.stepMin
      }
    } else servedPrev.set(served)
    peakPresent = Math.max(peakPresent, present)
    for (let a = 0; a < A; a++) {
      if (count[a] > peak[a]) {
        peak[a] = count[a]
        peakStep[a] = s
      }
      const st = statusOf((count[a] / AREAS[a].cap) * 100)
      if (st !== 'liber') minAglomerat[a] += DAY.stepMin
      if (st === 'foarte') {
        minFoarte[a] += DAY.stepMin
        crowdedPersonMin += count[a] * DAY.stepMin
      }
    }
    scenario.events.forEach((e, k) => {
      if (min >= e.start && min < e.end) eventPeak[k] = Math.max(eventPeak[k], occ[VENUES.findIndex((v) => v.name === e.venue)])
    })
    areaSeries.push(Array.from(count))
    revenueSeries.push(Math.round(revenueSoFar))
    lostSeries.push(lostSoFar)
    if (jackpot) prizeSeries.push(prizes)
    if (mode.flow)
      waitSeries.push(
        WAIT_VENUES.map((v) => {
          const rate = COMMERCE[vCat[v]].rate
          const wait = REALISM
            ? WAIT.serviceMin + (vq[v] / rate) * DAY.stepMin // coada adevărată, care rămâne de la un pas la altul
            : WAIT.serviceMin + (Math.max(0, served[v] + lostNow[v] - rate) / rate) * DAY.stepMin
          return Math.min(WAIT.maxMin + 1, Math.round(wait)) // peste maxMin, „peste 30 de minute”
        }),
      )
    for (let k = 0; k < GATES.length; k++) queue[k] = Math.max(0, queue[k] + gateIn[k][s] - capStep)
    queueSeries.push(queue.slice())

    // Ce măsoară senzorii la sfârșitul pasului; FLOW decide pe asta la începutul pasului următor.
    if (estimate) {
      txZone.fill(0)
      for (let v = 0; v < V; v++) txZone[vArea[v]] += REALISM ? paid[v] : served[v]
      const obs = observe({ people: count, total: present, tx: txZone, txCap: TX_CAP }, cfg.seed, s, cfg.sensorNoise, cfg.adoption)
      estSeries.push(
        estimate(present, obs).map((z, a) => {
          seen[a] = Math.round(z.estimate)
          const low = Math.round(z.low)
          const high = Math.round(z.high)
          if (count[a] >= AREAS[a].cap * 0.1) {
            errSum += Math.abs(seen[a] - count[a]) / count[a]
            pairs++
            if (count[a] >= low && count[a] <= high) inside++
          }
          return [seen[a], low, high, z.sources.reduce((m, id) => m | (1 << SOURCE_IDS.indexOf(id)), 0)]
        }),
      )
    }
    if (!mode.flow) seenHist.push(Array.from(estimate ? seen : count))
  }
  // Închiderea, la 03:00: cine mai e în stațiune iese; urmărim coada până se golește.
  for (let i = 0; i < N; i++) if (state[i] === 1) depart(i, STEPS)
  for (let s = STEPS; s < STEPS + AFTER && (queue.some((q) => q > 0) || gateIn.some((a) => a.subarray(s).some((x) => x > 0))); s++) {
    for (let k = 0; k < GATES.length; k++) queue[k] = Math.max(0, queue[k] + gateIn[k][s] - capStep)
    queueSeries.push(queue.slice())
  }
  let peakQueue = 0
  let queuePersonMin = 0
  for (const row of queueSeries)
    for (const q of row) {
      peakQueue = Math.max(peakQueue, q)
      queuePersonMin += q * DAY.stepMin
    }

  const near = (list: { step: number; areaIndex: number }[], x: { step: number; areaIndex: number }) =>
    list.some((y) => y.areaIndex === x.areaIndex && Math.abs(y.step - x.step) <= ALERT_MATCH)
  // Ținta e judecată pe adevăr, la orizontul prognozei (15 minute de la începutul pasului = sfârșitul celui de-al doilea pas de după).
  for (const x of alerts) {
    const at = x.step + ALERT_HORIZON - 1
    if (x.plan.move > 0 && at < STEPS) x.reached = areaSeries[at][x.areaIndex] < (AREAS[x.areaIndex].cap * cfg.redirectTarget) / 100
  }
  const withPlan = alerts.filter((x) => x.reached !== null)

  const sum = (arr: ArrayLike<number>) => {
    let t = 0
    for (let k = 0; k < arr.length; k++) t += arr[k]
    return t
  }
  const cats = Object.keys(CAT_LABEL) as Cat[]
  const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
  return {
    scenario: { id: scenario.id, title: scenario.title, date: scenario.date, about: scenario.about },
    flow: mode.flow,
    deals: mode.deals,
    jackpot,
    prizeSeries: jackpot ? prizeSeries : undefined,
    people: N,
    areaSeries,
    dealsAt,
    revenueSeries,
    lostSeries,
    kpi: {
      peakPresent,
      revenue: Math.round(sum(revenue)),
      gross: Math.round(gross),
      transactions: sum(tx),
      lostSales: sum(lost),
      lostValue: Math.round(lostValue),
      wastedTrips: wasted,
      crowdedPersonMin,
      crossings: crossingsOf(areaSeries).length,
      avgWalkM: Math.round(walkedM / N),
      dealsRedeemed: jackpot ? prizes : dealsRedeemed,
      discountCost: Math.round(discountCost),
      prizes,
      prizeCost: prizes * cfg.prizeCost,
      alerts: alerts.length,
    },
    areas: AREAS.map((a, i) => ({
      id: a.id,
      name: a.name,
      cap: a.cap,
      peak: Math.round((peak[i] / a.cap) * 100),
      peakAt: clockOf(peakStep[i]),
      minAglomerat: minAglomerat[i],
      minFoarte: minFoarte[i],
    })),
    byCat: cats.map((cat) => {
      const ids = VENUES.filter((v) => v.cat === cat).map((v) => v.id)
      const total = (arr: ArrayLike<number>) => ids.reduce((x, id) => x + arr[id], 0)
      return { cat, label: CAT_LABEL[cat], visits: total(visits), revenue: Math.round(total(revenue)), transactions: total(tx), lost: total(lost) }
    }),
    venues: VENUES.map((v) => ({ id: v.id, visits: visits[v.id], revenue: Math.round(revenue[v.id]), transactions: tx[v.id], lost: lost[v.id] })),
    byPersona: PERSONAS.map((who, p) => ({
      id: who.id,
      name: who.name,
      people: peopleByPersona[p],
      revenue: Math.round(spent[p]),
      avgSpend: peopleByPersona[p] ? Math.round(spent[p] / peopleByPersona[p]) : 0,
    })),
    events: scenario.events.map((e, k) => ({ name: e.name, venue: e.venue, time: `${fmt(e.start)} – ${fmt(e.end)}`, peak: eventPeak[k] })),
    alerts,
    dosing: mode.flow
      ? {
          needed: withPlan.length,
          reached: withPlan.filter((x) => x.reached).length,
          capped: alerts.filter((x) => x.plan.capped).length,
          notified: alerts.reduce((t, x) => t + x.notified, 0),
          followers: alerts.reduce((t, x) => t + x.followers, 0),
          moved: pushMoved,
          pushRevenue: Math.round(pushRevenue),
        }
      : undefined,
    forecast: mode.flow ? undefined : scoreForecasts(seenHist, areaSeries, scenario, cfg),
    waits: mode.flow ? { venues: WAIT_VENUES, series: waitSeries } : undefined,
    exit: {
      capPerMin,
      queue: queueSeries.map((r) => r.map(Math.round)),
      peakQueue: Math.round(peakQueue),
      peakWaitMin: Math.round((peakQueue / capPerMin) * 10) / 10,
      queuePersonMin: Math.round(queuePersonMin),
      clearedAt: clockOf(queueSeries.length),
      wave: waveEv
        ? {
            at: clockOf(waveStep),
            leavers: waveLeavers,
            salesAfter: revenueSeries[Math.min(STEPS - 1, waveStep + 11)] - revenueSeries[waveStep - 1],
          }
        : undefined,
      stay: { offered: stayOffered, accepted: stayAccepted, revenue: Math.round(stayRevenue) },
    },
    byStyle: STYLES
      ? STYLE_LIST.map((st, k) => {
          let people = 0
          for (let i = 0; i < N; i++) if (style[i] === k) people++
          return {
            id: st.id,
            name: st.name,
            people,
            avgSpend: people ? Math.round(styleSpent[k] / people) : 0,
            balked: styleBalked[k],
            avgWaitMin: styleJoined[k] ? Math.round((styleWait[k] / styleJoined[k]) * 10) / 10 : 0,
          }
        })
      : undefined,
    realism: REALISM
      ? {
          entry: {
            lanesPerGate: ENTRY.lanesPerGate,
            perStep: entryPerStep,
            entered,
            neverIn: N - entered,
            avgWaitMin: entered ? Math.round((entryWaitSum / entered) * 10) / 10 : 0,
            maxWaitMin: entryWaitMax,
            peakQueue: Math.max(0, ...entrySeries.map((r) => r.reduce((t, x) => t + x, 0))),
            queue: entrySeries,
            fullMin: fullSteps * DAY.stepMin,
          },
          venues: {
            joined: venueJoined,
            balked: sum(lost),
            avgWaitMin: venueJoined ? Math.round((venueWaitSum / venueJoined) * 10) / 10 : 0,
            queuePersonMin: Math.round(venueQueuePersonMin),
          },
          toilets: {
            units: toiletUnits,
            trips: toiletTrips,
            avgWaitMin: toiletTrips ? Math.round((toiletWaitSum / toiletTrips) * 10) / 10 : 0,
            maxWaitMin: Math.round(toiletWaitMax),
            peakQueue: Math.round(toiletPeakQueue),
          },
          density: AREAS.map((a, k) => ({
            id: a.id,
            usableM2: Math.round(USABLE[k]),
            peakPerM2: Math.round(peakPerM2[k] * 100) / 100,
            minCritic: minCritic[k],
          })),
        }
      : undefined,
    est: useEst
      ? {
          series: estSeries,
          precision: {
            mape: pairs ? Math.round((errSum / pairs) * 1000) / 10 : 0,
            coverage: pairs ? Math.round((inside / pairs) * 1000) / 10 : 0,
            falseAlerts: alerts.filter((x) => !near(truthAlerts, x)).length,
            missedAlerts: truthAlerts.filter((x) => !near(alerts, x)).length,
            truthAlerts: truthAlerts.length,
          },
        }
      : undefined,
  }
}

/** P0-3: pe o zi fără FLOW, ce alerte ar fi dat fiecare regulă pe ce vede FLOW (`seen`, pe pași), cu câte minute înainte ca zona să
 *  treacă de 85% pe adevăr, cât greșește fiecare prognoză și ce ar fi arătat banda „Următoarea oră”. Ziua fără FLOW e singura
 *  în care alertele nu schimbă viitorul. O alertă e „adevărată” dacă zona e peste 85% în cel mult 30 de minute; doar ea dă avans. */
function scoreForecasts(seen: number[][], truth: number[][], scenario: Scenario, cfg: SimConfig): ForecastScore {
  const T = truth.length
  const H = HORIZONS[HORIZONS.length - 1] // banda: o oră
  const total = truth.map((r) => r.reduce((a, b) => a + b, 0)) // porțile numără exact
  const lim = AREAS.map((a) => (a.cap * THRESHOLDS.foarte) / 100)
  const prog = scheduleForecast(scenario.events, cfg.mix, T)
  const delay = Math.ceil(cfg.operatorDelayMin / DAY.stepMin)
  const machines = FORECAST_RULES.map(() => alertMachine(delay))
  const triggers = FORECAST_RULES.map(() => [] as { s: number; z: number }[])
  const err = { linear: HORIZONS.map(() => [0, 0]), program: HORIZONS.map(() => [0, 0]) }
  // banda: în câți pași trece zona de 85% după fiecare prognoză (0 = nu în ora următoare sau e deja peste)
  const eta = { linear: [] as number[][], program: [] as number[][] }
  const at = (t: number, z: number) => (t >= 0 ? seen[t][z] : 0)
  for (let t = 0; t < T; t++) {
    prog.learn(t, total[t], seen[t])
    eta.linear[t] = []
    eta.program[t] = []
    const s = t + 1 // FLOW decide la începutul pasului următor, pe estimarea de la sfârșitul acestuia
    for (let z = 0; z < A; z++) {
      const [now, p1, p2] = [seen[t][z], at(t - 1, z), at(t - 2, z)]
      const fl = Array.from({ length: H + 1 }, (_, h) => linear(now, p2, h))
      const fp = Array.from({ length: H + 1 }, (_, h) => prog.predict(t, z, total[t], now, p2, h))
      const first = (f: number[]) => (now >= lim[z] ? 0 : Math.max(0, f.findIndex((x) => x >= lim[z])))
      eta.linear[t][z] = first(fl)
      eta.program[t][z] = first(fp)
      const warn = [
        now >= 0.7 * AREAS[z].cap && now + 2 * (now - p1) >= lim[z],
        Math.max(now, fl[4]) >= lim[z],
        Math.max(now, fl[ALERT_HORIZON]) >= lim[z],
        now >= lim[z] || fp.slice(1, ALERT_HORIZON + 1).some((x) => x >= lim[z]),
      ]
      // aprobarea vine după `delay` pași; avansul se socotește de la momentul în care operatorul vede alerta
      machines.forEach((m, k) => s < T && m.tick(z, s, warn[k]) && triggers[k].push({ s: s - delay, z }))
      if (t < 2) continue
      HORIZONS.forEach((h, i) => {
        const real = t + h < T ? truth[t + h][z] : 0
        if (real < AREAS[z].cap * 0.1) return
        err.linear[i][0] += Math.abs(fl[h] - real) / real
        err.program[i][0] += Math.abs(fp[h] - real) / real
        err.linear[i][1]++
        err.program[i][1]++
      })
    }
  }
  const cross = crossingsOf(truth)
  const crossings = cross.length
  const leads = FORECAST_RULES.map(() => [] as number[])
  const missed = FORECAST_RULES.map(() => 0)
  const early = { linear: 0, program: 0 }
  for (const { z, t } of cross) {
    triggers.forEach((list, k) => {
      // cea mai recentă alertă din cele 30 de minute dinainte; zona trece de prag la sfârșitul pasului t
      const last = list.reduce((m, x) => (x.z === z && x.s <= t && x.s >= t - 5 ? Math.max(m, x.s) : m), -1)
      if (last < 0) missed[k]++
      else leads[k].push((t - last + 1) * DAY.stepMin)
    })
    // în bandă cu 30–60 de minute înainte (estimarea de la sfârșitul pasului u, trecerea la sfârșitul pasului t)
    for (const m of ['linear', 'program'] as const) if (eta[m].slice(Math.max(0, t - H), t - 5).some((r) => r[z] > 0)) early[m]++
  }
  const bandOf = (m: 'linear' | 'program') => {
    let listed = 0
    let right = 0
    const off: number[] = []
    for (let t = 2; t + H < T; t++)
      for (let z = 0; z < A; z++) {
        if (!eta[m][t][z]) continue
        listed++
        const hit = truth.slice(t + 1, t + H + 1).findIndex((r) => r[z] >= lim[z])
        if (hit < 0) continue
        right++
        off.push(Math.abs(hit + 1 - eta[m][t][z]) * DAY.stepMin)
      }
    off.sort((a, b) => a - b)
    return {
      right: listed ? Math.round((right / listed) * 1000) / 10 : 0,
      early: crossings ? Math.round((early[m] / crossings) * 1000) / 10 : 0,
      etaOff: off.length ? off[off.length >> 1] : 0,
    }
  }
  const pct = ([sum, n]: number[]) => (n ? Math.round((sum / n) * 1000) / 10 : 0)
  return {
    crossings,
    rules: triggers.map((list, k) => ({
      lead: leads[k].length ? Math.round((leads[k].reduce((a, b) => a + b, 0) / leads[k].length) * 10) / 10 : 0,
      missed: missed[k],
      falseAlerts: list.filter((x) => !truth.slice(Math.max(0, x.s - 1), x.s + 6).some((r) => r[x.z] >= lim[x.z])).length,
      alerts: list.length,
    })),
    mape: { linear: err.linear.map(pct), program: err.program.map(pct) },
    band: { linear: bandOf('linear'), program: bandOf('program') },
  }
}

export interface CompareItem {
  label: string
  without: string
  with: string
  delta: string
  good: boolean
}

export interface Comparison {
  scenarioId: string
  plus: CompareItem[]
  minus: CompareItem[]
  /** Cât din diferența de vânzări vine din oferte: zi cu FLOW și oferte minus aceeași zi cu FLOW fără oferte. */
  dealsEffect: { revenueDelta: number; revenuePct: number; discountCost: number; redeemed: number }
  salesDeltaPct: number
  /** Lanțul vânzărilor: fără FLOW → cu FLOW fără oferte → cu FLOW și oferte. */
  chain: { without: number; flowNoDeals: number; flow: number; steeringPct: number }
  losers: { name: string; delta: number }[]
  winners: { name: string; delta: number }[]
}

const nf = new Intl.NumberFormat('ro-RO')
const pct = (a: number, b: number) => (a === 0 ? 0 : ((b - a) / a) * 100)
const signed = (v: number, unit = '') => `${v > 0 ? '+' : ''}${nf.format(Math.round(v * 10) / 10)}${unit}`

/** Compară ziua cu FLOW cu perechea ei fără FLOW. Fiecare rând ajunge la plusuri sau la minusuri după semnul diferenței. */
export function compareDays(base: DayResult, flow: DayResult, flowNoDeals: DayResult): Comparison {
  const items: CompareItem[] = []
  const add = (label: string, a: number, b: number, lowerIsBetter: boolean, unit = '') => {
    if (a === b) return
    items.push({
      label,
      without: nf.format(a) + unit,
      with: nf.format(b) + unit,
      delta: `${signed(b - a, unit)} (${signed(pct(a, b), '%')})`,
      good: lowerIsBetter ? b < a : b > a,
    })
  }
  const worst = (d: DayResult) => Math.max(...d.areas.map((a) => a.peak))
  const minFoarte = (d: DayResult) => d.areas.reduce((x, a) => x + a.minFoarte, 0)
  add('Vârful celei mai aglomerate zone', worst(base), worst(flow), true, '%')
  add('Minute „Foarte aglomerat”, toate zonele', minFoarte(base), minFoarte(flow), true, ' min')
  add('Persoane-minute în zone foarte aglomerate', base.kpi.crowdedPersonMin, flow.kpi.crowdedPersonMin, true)
  add('Treceri peste 85% (o zonă devine „Foarte aglomerat”)', base.kpi.crossings, flow.kpi.crossings, true)
  add('Drumuri făcute degeaba (zonă plină)', base.kpi.wastedTrips, flow.kpi.wastedTrips, true)
  add('Vârful cozii la porțile de ieșire', base.exit.peakQueue, flow.exit.peakQueue, true)
  add('Așteptarea maximă la ieșire', base.exit.peakWaitMin, flow.exit.peakWaitMin, true, ' min')
  add('Minute-persoană la coadă la ieșire', base.exit.queuePersonMin, flow.exit.queuePersonMin, true)
  if (base.exit.wave && flow.exit.wave)
    add(`Vânzări în ora de după headliner (de la ${base.exit.wave.at})`, base.exit.wave.salesAfter, flow.exit.wave.salesAfter, false, ' lei')
  add('Vânzări încasate', base.kpi.revenue, flow.kpi.revenue, false, ' lei')
  add('Vânzări fără reducere (prețul întreg)', base.kpi.gross, flow.kpi.gross, false, ' lei')
  add('Tranzacții', base.kpi.transactions, flow.kpi.transactions, false)
  add('Vânzări pierdute la coadă', base.kpi.lostSales, flow.kpi.lostSales, true)
  add('Mers pe jos, medie pe persoană', base.kpi.avgWalkM, flow.kpi.avgWalkM, true, ' m')
  base.events.forEach((e, k) => {
    if (!e.name.includes('ipoteză')) add(`Public la ${e.name} (vârf)`, e.peak, flow.events[k].peak, false)
  })
  if (flow.kpi.prizes > 0)
    items.push({
      label: 'Premii Jackpot (plătite de sponsor)',
      without: '0 lei',
      with: nf.format(flow.kpi.prizeCost) + ' lei',
      delta: `${nf.format(flow.kpi.prizes)} premii`,
      good: false,
    })
  if (flow.kpi.discountCost > 0)
    items.push({
      label: 'Reduceri acordate prin FLOW Deals',
      without: '0 lei',
      with: nf.format(flow.kpi.discountCost) + ' lei',
      delta: `${nf.format(flow.kpi.dealsRedeemed)} oferte folosite`,
      good: false,
    })

  const deltas = VENUES.filter((v) => COMMERCE[v.cat].price > 0)
    .map((v) => ({ name: v.name, delta: flow.venues[v.id].revenue - base.venues[v.id].revenue }))
    .sort((a, b) => a.delta - b.delta)
  const losing = deltas.filter((d) => d.delta < 0)
  if (losing.length)
    items.push({
      label: 'Locuri care au vândut mai puțin',
      without: '—',
      with: `${losing.length} din ${deltas.length}`,
      delta: `cel mai mult: ${losing[0].name}`,
      good: false,
    })
  const dealsDelta = flow.kpi.revenue - flowNoDeals.kpi.revenue
  return {
    scenarioId: base.scenario.id,
    plus: items.filter((i) => i.good),
    minus: items.filter((i) => !i.good),
    dealsEffect: {
      revenueDelta: dealsDelta,
      revenuePct: Math.round(pct(flowNoDeals.kpi.revenue, flow.kpi.revenue) * 10) / 10,
      discountCost: flow.kpi.discountCost,
      redeemed: flow.kpi.dealsRedeemed,
    },
    salesDeltaPct: Math.round(pct(base.kpi.revenue, flow.kpi.revenue) * 10) / 10,
    chain: {
      without: base.kpi.revenue,
      flowNoDeals: flowNoDeals.kpi.revenue,
      flow: flow.kpi.revenue,
      steeringPct: Math.round(pct(base.kpi.revenue, flowNoDeals.kpi.revenue) * 10) / 10,
    },
    losers: losing.slice(0, 5),
    winners: deltas.slice(-5).reverse().filter((d) => d.delta > 0),
  }
}

export interface Spread {
  /** Câte rulări cu hazard diferit au intrat în medie. */
  runs: number
  /** Medie, minim și maxim între rulări. În `spread`: diferența „cu FLOW” față de „fără FLOW”, în procente. */
  rows: { label: string; mean: number; min: number; max: number }[]
}

const SPREAD_LABELS = [
  'Vânzări încasate',
  'din care redirecționarea',
  'din care ofertele',
  'Persoane-minute în zone foarte aglomerate',
  'Minute „Foarte aglomerat”',
  'Vânzări pierdute la coadă',
  'Drumuri făcute degeaba',
  'Treceri peste 85%',
  'Minute-persoană la coadă la ieșire',
  'Vârful cozii la ieșire',
  'Vânzări fără reducere (prețul întreg)',
  'Tranzacții',
]
const minutesFoarte = (d: DayResult) => d.areas.reduce((x, a) => x + a.minFoarte, 0)
const effects = (base: DayResult, flow: DayResult, noDeals: DayResult) => [
  pct(base.kpi.revenue, flow.kpi.revenue),
  pct(base.kpi.revenue, noDeals.kpi.revenue),
  pct(noDeals.kpi.revenue, flow.kpi.revenue),
  pct(base.kpi.crowdedPersonMin, flow.kpi.crowdedPersonMin),
  pct(minutesFoarte(base), minutesFoarte(flow)),
  pct(base.kpi.lostSales, flow.kpi.lostSales),
  pct(base.kpi.wastedTrips, flow.kpi.wastedTrips),
  pct(base.kpi.crossings, flow.kpi.crossings),
  pct(base.exit.queuePersonMin, flow.exit.queuePersonMin),
  pct(base.exit.peakQueue, flow.exit.peakQueue),
  pct(base.kpi.gross, flow.kpi.gross),
  pct(base.kpi.transactions, flow.kpi.transactions),
]
const PRECISION_LABELS = [
  'Eroarea estimării (MAPE), %',
  'Adevărul în intervalul de 95%, %',
  'Alerte false',
  'Alerte ratate',
  'Alerte pe adevăr, în aceleași momente',
]
const precisionOf = (p: Precision) => [p.mape, p.coverage, p.falseAlerts, p.missedAlerts, p.truthAlerts]
const DOSING_LABELS = [
  'Alerte cu ceva de mutat',
  'Din ele, zona sub țintă după 15 minute, %',
  'Alerte plafonate',
  'Anunțați pe alertă',
  'Au acceptat sugestia, pe zi',
  'Au plecat de fapt, pe zi',
  'Vânzări din sugestii, lei',
]
const dosingOf = (d: Dosing) => [
  d.needed,
  d.needed ? (d.reached / d.needed) * 100 : 0,
  d.capped,
  d.needed ? d.notified / d.needed : 0,
  d.followers,
  d.moved,
  d.pushRevenue,
]
const FORECAST_LABELS = [
  'Treceri peste 85%, pe adevăr',
  ...FORECAST_RULES.flatMap((r) => [`${r.label}: avans mediu, min`, `${r.label}: treceri ratate`, `${r.label}: alerte false`, `${r.label}: alerte`]),
  ...['liniară', 'pe program'].flatMap((m) => HORIZONS.map((h) => `Eroarea prognozei ${m} la ${h * DAY.stepMin} min, %`)),
  ...['liniară', 'pe program'].flatMap((m) => [
    `Banda, prognoza ${m}: zone arătate care au trecut, %`,
    `Banda, prognoza ${m}: treceri arătate cu 30–60 min înainte, %`,
    `Banda, prognoza ${m}: eroarea orei estimate, min`,
  ]),
]
const forecastOf = (f: ForecastScore) => [
  f.crossings,
  ...f.rules.flatMap((r) => [r.lead, r.missed, r.falseAlerts, r.alerts]),
  ...f.mape.linear,
  ...f.mape.program,
  ...[f.band.linear, f.band.program].flatMap((b) => [b.right, b.early, b.etaOff]),
]
const EXIT_LABELS = [
  'Vârful cozii, fără FLOW',
  'Vârful cozii, cu FLOW',
  'Așteptarea maximă, fără FLOW, min',
  'Așteptarea maximă, cu FLOW, min',
  'Minute-persoană la coadă, fără FLOW',
  'Minute-persoană la coadă, cu FLOW',
  'Vânzări în ora de după headliner, fără FLOW, lei',
  'Vânzări în ora de după headliner, cu FLOW, lei',
  'Au primit „mai stai”',
  'Au acceptat',
  'Vânzări cât au mai stat, lei',
]
const exitOf = (base: DayResult, flow: DayResult) => [
  base.exit.peakQueue,
  flow.exit.peakQueue,
  base.exit.peakWaitMin,
  flow.exit.peakWaitMin,
  base.exit.queuePersonMin,
  flow.exit.queuePersonMin,
  base.exit.wave?.salesAfter ?? 0,
  flow.exit.wave?.salesAfter ?? 0,
  flow.exit.stay.offered,
  flow.exit.stay.accepted,
  flow.exit.stay.revenue,
]
const OFFER_LABELS = [
  'Vânzări, FLOW cu reduceri, %',
  'Vânzări, FLOW cu Jackpot, %',
  'Costul reducerilor, lei',
  'Costul premiilor (sponsor), lei',
  'Oferte folosite: reduceri',
  'Oferte folosite: Jackpot',
  'Persoane-minute foarte aglomerate, FLOW cu reduceri, %',
  'Persoane-minute foarte aglomerate, FLOW cu Jackpot, %',
  'Vânzări pierdute la coadă, FLOW cu reduceri, %',
  'Vânzări pierdute la coadă, FLOW cu Jackpot, %',
]
const offersOf = (base: DayResult, discount: DayResult, prize: DayResult) => [
  pct(base.kpi.revenue, discount.kpi.revenue),
  pct(base.kpi.revenue, prize.kpi.revenue),
  discount.kpi.discountCost,
  prize.kpi.prizeCost,
  discount.kpi.dealsRedeemed,
  prize.kpi.prizes,
  pct(base.kpi.crowdedPersonMin, discount.kpi.crowdedPersonMin),
  pct(base.kpi.crowdedPersonMin, prize.kpi.crowdedPersonMin),
  pct(base.kpi.lostSales, discount.kpi.lostSales),
  pct(base.kpi.lostSales, prize.kpi.lostSales),
]
const r1 = (v: number) => Math.round(v * 10) / 10
const spreadOf = (samples: number[][], labels = SPREAD_LABELS): Spread => ({
  runs: samples.length,
  rows: labels.map((label, i) => {
    const v = samples.map((x) => x[i])
    return { label, mean: r1(v.reduce((a, b) => a + b, 0) / v.length), min: r1(Math.min(...v)), max: r1(Math.max(...v)) }
  }),
})

export interface SimRun {
  config: SimConfig
  /** În ordinea din DAYS: zilele 1–3 fără FLOW, 4–6 aceleași scenarii cu FLOW, 7–8 seara cu headliner fără și cu FLOW. */
  days: DayResult[]
  compare: Comparison[]
  /** Pe scenariu: cât variază diferențele când schimbi doar hazardul. */
  spread: Spread[]
  /** Pe scenariu, când FLOW decide pe senzori: precizia estimării în ziua cu FLOW, pe toate rulările. */
  precision?: Spread[]
  /** Pe scenariu: dozarea alertelor în ziua cu FLOW, pe toate rulările. */
  dosing: Spread[]
  /** Pe scenariu: avansul alertelor și eroarea prognozei, măsurate în ziua fără FLOW (P0-3), pe toate rulările. */
  forecast: Spread[]
  /** Pe scenariu: ieșirea pe porți fără și cu FLOW (P1-1), pe toate rulările; valori, nu diferențe. */
  exit: Spread[]
  /** Pe scenariu: FLOW cu reduceri față de FLOW cu Jackpot (P1-3), fiecare față de ziua fără FLOW, pe toate rulările. */
  offers: Spread[]
  tookMs: number
}

/** Rulează cele 3 scenarii de câte 3 ori (fără FLOW, cu FLOW, cu FLOW fără oferte), apoi le repetă cu alt hazard.
 *  `onMain` primește rezultatul primei rulări imediat ce e gata; restul rulărilor doar completează intervalele. */
export async function runAll(cfg: SimConfig, onMain?: (r: SimRun) => void): Promise<SimRun> {
  const started = Date.now()
  const pause = () => new Promise<void>((r) => setImmediate(r))
  // pe scenariu: fără FLOW, cu FLOW și reduceri, cu FLOW și Jackpot, cu FLOW fără oferte; ziua afișată „cu FLOW” e cea din `offers`
  const triple = async (sc: Scenario, c: SimConfig) => {
    const base = runDay(sc, { flow: false, deals: false }, c)
    await pause()
    const discount = runDay(sc, { flow: true, deals: true }, c)
    await pause()
    const prize = runDay(sc, { flow: true, deals: true, jackpot: true }, c)
    await pause()
    const noDeals = runDay(sc, { flow: true, deals: false }, c)
    await pause()
    return { base, flow: c.offers === 'jackpot' ? prize : discount, discount, prize, noDeals }
  }
  const without: DayResult[] = []
  const withFlow: DayResult[] = []
  const compare: Comparison[] = []
  const samples: number[][][] = ALL_SCENARIOS.map(() => [])
  const precision: number[][][] = ALL_SCENARIOS.map(() => [])
  const dosing: number[][][] = ALL_SCENARIOS.map(() => [])
  const forecast: number[][][] = ALL_SCENARIOS.map(() => [])
  const exit: number[][][] = ALL_SCENARIOS.map(() => [])
  const offers: number[][][] = ALL_SCENARIOS.map(() => [])
  const collect = (k: number, r: Awaited<ReturnType<typeof triple>>) => {
    const { base, flow, noDeals } = r
    samples[k].push(effects(base, flow, noDeals))
    if (flow.est) precision[k].push(precisionOf(flow.est.precision))
    dosing[k].push(dosingOf(flow.dosing!))
    forecast[k].push(forecastOf(base.forecast!))
    exit[k].push(exitOf(base, flow))
    offers[k].push(offersOf(base, r.discount, r.prize))
  }
  for (const [k, sc] of ALL_SCENARIOS.entries()) {
    const r = await triple(sc, cfg)
    without.push(r.base)
    withFlow.push(r.flow)
    compare.push(compareDays(r.base, r.flow, r.noDeals))
    collect(k, r)
  }
  const result = (): SimRun => ({
    config: cfg,
    days: DAYS.map((d) => (d.flow ? withFlow : without)[d.scenario]),
    compare,
    spread: samples.map((s) => spreadOf(s)),
    precision: cfg.estimator === 'senzori' ? precision.map((p) => spreadOf(p, PRECISION_LABELS)) : undefined,
    dosing: dosing.map((p) => spreadOf(p, DOSING_LABELS)),
    forecast: forecast.map((p) => spreadOf(p, FORECAST_LABELS)),
    exit: exit.map((p) => spreadOf(p, EXIT_LABELS)),
    offers: offers.map((p) => spreadOf(p, OFFER_LABELS)),
    tookMs: Date.now() - started,
  })
  onMain?.(result())
  for (let r = 1; r < cfg.runs; r++)
    for (const [k, sc] of ALL_SCENARIOS.entries()) collect(k, await triple(sc, { ...cfg, seed: cfg.seed + r }))
  return result()
}
