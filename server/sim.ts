import {
  APP_SHARE,
  EMERGENCY_MESSAGE,
  HOTSPOT,
  HOTSPOT_EVENT,
  MAP,
  OPTIONS,
  OPTION_BY_ID,
  PHASES,
  PHASE_INFO,
  PUBLIC_MESSAGE,
  SPONSOR,
  START_ZONE,
  VIBES,
  ZONES,
  ZONE_BY_ID,
  routeBetween,
} from '../shared/fixture'
import { nearestHelp } from '../shared/paths'
import {
  REDIRECT,
  THRESHOLDS,
  dealGate,
  eligibleOptions,
  forecast10,
  pickByRules,
  planRedirect,
  ruleExplanation,
  slopeOf,
  statusOf,
  trendOf,
  trendSummary,
} from '../shared/rules'
import type {
  Alert,
  Claim,
  RouteView,
  Decision,
  Offer,
  OpsState,
  Option,
  Phase,
  PublicState,
  Rec,
  Results,
  SimEvent,
  Status,
  Vibe,
  ZoneId,
  ZoneState,
} from '../shared/types'

export interface Participant {
  vibe: Vibe | null
  zoneId: ZoneId
  followed: boolean
  /** Cererea de ajutor a participantului, dacă are una activă. */
  help: { at: string; ack: boolean } | null
}

export interface State {
  phase: Phase
  emergency: boolean
  density: Record<ZoneId, number>
  history: Record<ZoneId, number[]>
  alert: Alert | null
  ai: OpsState['ai']
  aiNote: string | null
  recs: Partial<Record<Vibe, Rec>>
  offer: Offer
  claims: Claim[]
  participants: Map<string, Participant>
  peak: number
  log: SimEvent[]
}

const MAX_PARTICIPANTS = 500
const STEP = 2 // puncte procentuale pe secundă reală (= un minut simulat)
const PEAK_WITHOUT = 91 // vârful DEMO la Center Stage dacă operatorul nu intervine

/** Densitățile-țintă ale fiecărei faze. Toate sunt valori DEMO. */
export function targets(phase: Phase, decision: Decision | null): Record<ZoneId, number> {
  const i = PHASES.indexOf(phase)
  const t: Record<ZoneId, number> = { center: 42, arena: 48, beraria: 30, parc: 35, planete: 20, partners: 25, gate: 30 }
  if (i >= 1) Object.assign(t, { center: 80, gate: 45, arena: 52 })
  if (i >= 2) t.partners = 56 // chiar sub prag, ca oprirea ofertei să vină la 2 secunde după pasul următor
  if (decision === 'rejected') t.center = PEAK_WITHOUT
  if (decision === 'approved' && i >= 2) Object.assign(t, { center: 76, beraria: 44, parc: 46, planete: 32, arena: 55 })
  if (i >= 3) t.partners = 71
  if (i >= 4) Object.assign(t, { center: decision === 'approved' ? 68 : 88, gate: 35 })
  return t
}

export function createState(): State {
  const density = targets('idle', null)
  return {
    phase: 'idle',
    emergency: false,
    density,
    history: Object.fromEntries(ZONES.map((z) => [z.id, [density[z.id]]])) as Record<ZoneId, number[]>,
    alert: null,
    ai: 'idle',
    aiNote: null,
    recs: {},
    offer: { status: 'off' },
    claims: [],
    participants: new Map(),
    peak: density[HOTSPOT],
    log: [],
  }
}

const log = (s: State, text: string) => {
  s.log.unshift({ clock: PHASE_INFO[s.phase].clock, text })
  s.log.length = Math.min(s.log.length, 30)
}

const statusMap = (s: State) =>
  Object.fromEntries(ZONES.map((z) => [z.id, statusOf(s.density[z.id])])) as Record<ZoneId, Status>

/** Eligibil = zonă „Liber”, alta decât cea aglomerată, cu traseu aprobat până la ea. */
export const currentEligible = (s: State): Option[] =>
  eligibleOptions(OPTIONS, statusMap(s), HOTSPOT).filter((o) => routeBetween(HOTSPOT, o.zoneId))

const walkTo = (zone: ZoneId) => routeBetween(HOTSPOT, zone)?.walkMin ?? 0

function record(s: State) {
  for (const z of ZONES) {
    const h = s.history[z.id]
    h.push(s.density[z.id])
    if (h.length > 30) h.shift()
  }
  s.peak = Math.max(s.peak, s.density[HOTSPOT])
  if (s.offer.status === 'active' && statusOf(s.density[SPONSOR.zoneId]) !== 'liber') {
    s.offer = { status: 'paused_auto', pausedReason: `${ZONE_BY_ID[SPONSOR.zoneId].name} a trecut de pragul „Liber”.` }
    log(s, 'FLOW a oprit oferta pentru utilizatorii noi: zona standului s-a aglomerat.')
  }
}

function createAlert(s: State) {
  const h = s.history[HOTSPOT]
  const [hh, mm] = PHASE_INFO[s.phase].clock.split(':').map(Number)
  const facts = {
    zoneId: HOTSPOT,
    density: s.density[HOTSPOT],
    slope: slopeOf(h),
    forecast10: forecast10(h),
    eventName: HOTSPOT_EVENT.name,
    eventTime: HOTSPOT_EVENT.time,
    minutesToEvent: HOTSPOT_EVENT.minutes - (hh * 60 + mm),
  }
  const eligible = currentEligible(s)
  // Câți trebuie mutați și câtor le trimitem sugestia: aceeași regulă ca în simularea pe zile, pe zonele cu alternative.
  const people = (id: ZoneId) => Math.round((ZONE_BY_ID[id].cap * s.density[id]) / 100)
  const cap = ZONE_BY_ID[HOTSPOT].cap
  const plan = planRedirect({
    cap,
    now: people(HOTSPOT),
    forecast: (cap * facts.forecast10) / 100,
    target: REDIRECT.target,
    followRate: REDIRECT.followRate,
    reachable: Math.round(people(HOTSPOT) * APP_SHARE),
    free: [...new Set(eligible.map((o) => o.zoneId))].map((id) => ({
      id,
      room: Math.floor((ZONE_BY_ID[id].cap * THRESHOLDS.aglomerat) / 100) - people(id),
      dist: walkTo(id),
    })),
  })
  s.alert = {
    facts,
    summary: trendSummary(facts, ZONE_BY_ID[HOTSPOT].name),
    source: 'rules',
    decision: 'pending',
    publicMessage: PUBLIC_MESSAGE,
    plan,
  }
  for (const { id } of VIBES) {
    const o = pickByRules(id, eligible)
    if (o)
      s.recs[id] = {
        vibe: id,
        optionId: o.id,
        explanation: ruleExplanation(o, ZONE_BY_ID[o.zoneId].name, walkTo(o.zoneId)),
        source: 'rules',
      }
  }
  log(s, `Alertă: estimare ${facts.forecast10}% la ${ZONE_BY_ID[HOTSPOT].name} în 10 minute.`)
}

/** Un pas de simulare. Întoarce true dacă tocmai s-a creat alerta (semnal pentru apelul AI). */
export function tick(s: State): boolean {
  if (s.phase === 'idle') return false
  const t = targets(s.phase, s.alert?.decision ?? null)
  for (const z of ZONES) {
    const d = t[z.id] - s.density[z.id]
    s.density[z.id] += Math.sign(d) * Math.min(STEP, Math.abs(d))
  }
  record(s)
  // Regula alertei: zona este deja aglomerată și estimarea trece de pragul „Foarte aglomerat”.
  if (!s.alert && statusOf(s.density[HOTSPOT]) !== 'liber' && statusOf(forecast10(s.history[HOTSPOT])) === 'foarte') {
    createAlert(s)
    return true
  }
  return false
}

/** Avansează scenariul. Întoarce un mesaj de eroare dacă pasul nu este permis. */
export function next(s: State): string | null {
  if (s.phase === 'results') return 'Scenariul s-a încheiat. Apasă „Reset”.'
  if (s.phase === 'inflow' && !s.alert) return 'Așteaptă alerta.'
  if (s.alert?.decision === 'pending') return 'Decide întâi alerta: Aprobă sau Respinge.'
  advance(s)
  return null
}

function advance(s: State, snap = true) {
  if (snap) {
    // Fiecare fază pornește din același punct, oricât a așteptat prezentatorul.
    s.density = targets(s.phase, s.alert?.decision ?? null)
    record(s)
    record(s) // de două ori: panta pornește de la zero în faza nouă
  }
  s.phase = PHASES[PHASES.indexOf(s.phase) + 1]
  log(s, PHASE_INFO[s.phase].label)
}

export function decide(s: State, decision: 'approved' | 'rejected'): string | null {
  if (!s.alert) return 'Nu există nicio alertă.'
  if (s.alert.decision === 'approved') return 'Alerta este deja aprobată.'
  s.alert.decision = decision
  log(s, decision === 'approved' ? 'Operatorul a aprobat mesajul și traseele.' : 'Operatorul a respins recomandarea.')
  // fără salt de densitate: cu cât aprobă mai devreme, cu atât vârful rămâne mai jos
  if (decision === 'approved' && s.phase === 'inflow') advance(s, false)
  return null
}

export function setOffer(s: State, on: boolean): string | null {
  if (!on) {
    s.offer = { status: 'off' }
    log(s, 'Operatorul a oprit oferta.')
    return null
  }
  if (s.emergency) return 'Ofertele sunt suspendate în modul urgență.'
  if (statusOf(s.density[SPONSOR.zoneId]) !== 'liber') return 'Oferta nu poate porni: zona standului nu este „Liber”.'
  s.offer = { status: 'active' }
  log(s, `Operatorul a pornit oferta ${SPONSOR.name}.`)
  return null
}

export function setEmergency(s: State, on: boolean) {
  s.emergency = on
  if (on && s.offer.status === 'active') s.offer = { status: 'off' }
  log(s, on ? 'Mod urgență pornit de operator.' : 'Mod urgență oprit.')
}

export function participant(s: State, pid: string): Participant | null {
  let p = s.participants.get(pid)
  if (!p) {
    if (s.participants.size >= MAX_PARTICIPANTS) return null
    p = { vibe: null, zoneId: START_ZONE, followed: false, help: null }
    s.participants.set(pid, p)
  }
  return p
}

/** Butonul de urgență al participantului. Merge oricând: nu așteaptă aprobarea operatorului și nu ține de „Mod urgență”. */
export function setHelp(s: State, pid: string, on: boolean): string | null {
  const p = participant(s, pid)
  if (!p) return 'Participant invalid.'
  if (on && !p.help) {
    p.help = { at: PHASE_INFO[s.phase].clock, ack: false }
    log(s, `Cerere de ajutor din ${ZONE_BY_ID[p.zoneId].name}.`)
  } else if (!on && p.help) {
    p.help = null
    log(s, 'Un participant și-a anulat cererea de ajutor.')
  }
  return null
}

export function ackHelp(s: State, pid: string): string | null {
  const p = s.participants.get(pid)
  if (!p?.help) return 'Cererea nu mai există.'
  p.help.ack = true
  log(s, `Operatorul a preluat cererea de ajutor din ${ZONE_BY_ID[p.zoneId].name}.`)
  return null
}

const helpFor = (zoneId: ZoneId) => {
  const z = ZONE_BY_ID[zoneId]
  const h = nearestHelp([z.x, z.y])
  const hop = Math.hypot(h.points[0][0] - z.x, h.points[0][1] - z.y) // din mijlocul zonei până la alee
  const route: RouteView = { from: zoneId, to: zoneId, points: [[z.x, z.y], ...h.points], walkMin: Math.ceil(((hop + h.length) * MAP.metersPerUnit) / 75) }
  return { point: h.name, route }
}

const gateFor = (s: State, p: Participant) =>
  dealGate({
    offer: s.offer.status,
    standStatus: statusOf(s.density[SPONSOR.zoneId]),
    myZoneStatus: statusOf(s.density[p.zoneId]),
    emergency: s.emergency,
  })

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const newCode = (s: State): string => {
  for (;;) {
    const code = 'ZEST-' + Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')
    if (!s.claims.some((c) => c.code === code)) return code
  }
}

export function claim(s: State, pid: string): { claim?: Claim; error?: string } {
  const p = participant(s, pid)
  if (!p) return { error: 'Prea mulți participanți în demo.' }
  const existing = s.claims.find((c) => c.participantId === pid)
  if (existing) return { claim: existing }
  const gate = gateFor(s, p)
  if (!gate.ok) return { error: gate.reason! }
  const c: Claim = { code: newCode(s), participantId: pid, claimedAt: PHASE_INFO[s.phase].clock }
  s.claims.push(c)
  log(s, `Cod revendicat: ${c.code}.`)
  return { claim: c }
}

/** Recomandarea servită acum acestui participant: cea stocată, dacă zona ei mai este eligibilă. */
function recFor(s: State, p: Participant): Rec | null {
  if (!p.vibe) return null
  const eligible = currentEligible(s)
  const stored = s.recs[p.vibe]
  if (stored && eligible.some((o) => o.id === stored.optionId)) return stored
  const o = pickByRules(p.vibe, eligible)
  return o
    ? {
        vibe: p.vibe,
        optionId: o.id,
        explanation: ruleExplanation(o, ZONE_BY_ID[o.zoneId].name, walkTo(o.zoneId)),
        source: 'rules',
      }
    : null
}

const approved = (s: State) => s.alert?.decision === 'approved' && !s.emergency

export function arrive(s: State, pid: string, target: 'rec' | 'deal'): string | null {
  const p = participant(s, pid)
  if (!p) return 'Prea mulți participanți în demo.'
  if (target === 'deal') {
    const c = s.claims.find((x) => x.participantId === pid)
    if (!c) return 'Nu ai un cod revendicat.'
    p.zoneId = SPONSOR.zoneId
    if (!c.scannedAt) {
      c.scannedAt = PHASE_INFO[s.phase].clock
      log(s, `Cod scanat la stand: ${c.code}.`)
    }
    return null
  }
  const rec = approved(s) && p.zoneId === HOTSPOT ? recFor(s, p) : null
  if (!rec) return 'Nu ai o recomandare activă.'
  p.zoneId = OPTION_BY_ID[rec.optionId].zoneId
  p.followed = true
  return null
}

export function zoneStates(s: State): ZoneState[] {
  return ZONES.map((z) => ({
    id: z.id,
    density: s.density[z.id],
    status: statusOf(s.density[z.id]),
    trend: trendOf(s.history[z.id]),
    forecast10: forecast10(s.history[z.id]),
  }))
}

function results(s: State): Results | null {
  if (s.phase !== 'results' || !s.alert) return null
  return {
    decision: s.alert.decision,
    peakWith: s.peak,
    peakWithout: PEAK_WITHOUT,
    claimed: s.claims.length,
    scanned: s.claims.filter((c) => c.scannedAt).length,
    followed: [...s.participants.values()].filter((p) => p.followed).length,
  }
}

/** Vederea participantului. Alerta, recomandările și traseele apar doar după aprobarea operatorului. */
export function publicView(s: State, pid: string): PublicState | null {
  const p = participant(s, pid)
  if (!p) return null
  const ok = approved(s)
  const rec = ok && p.zoneId === HOTSPOT ? recFor(s, p) : null
  const myClaim = s.claims.find((c) => c.participantId === pid) ?? null
  const gate = gateFor(s, p)
  return {
    simulated: true,
    phase: s.phase,
    clock: PHASE_INFO[s.phase].clock,
    zones: zoneStates(s),
    me: { zoneId: p.zoneId, vibe: p.vibe, help: p.help && { ...p.help, ...helpFor(p.zoneId) } },
    emergency: s.emergency ? EMERGENCY_MESSAGE : null,
    message: ok ? s.alert!.publicMessage : null,
    rec: rec && {
      option: OPTION_BY_ID[rec.optionId],
      explanation: rec.explanation,
      source: rec.source,
      route: routeBetween(p.zoneId, OPTION_BY_ID[rec.optionId].zoneId)!,
    },
    noAlternative: ok && p.zoneId === HOTSPOT && !!p.vibe && !rec,
    deal: s.emergency
      ? null
      : {
          sponsor: SPONSOR.name,
          title: SPONSOR.title,
          zoneId: SPONSOR.zoneId,
          canClaim: gate.ok && !myClaim,
          reason: myClaim ? null : gate.reason,
          claim: myClaim,
          route: myClaim && p.zoneId !== SPONSOR.zoneId ? routeBetween(p.zoneId, SPONSOR.zoneId) : null,
        },
    results: results(s),
  }
}

export function opsView(s: State, publicUrl: string): OpsState {
  return {
    simulated: true,
    phase: s.phase,
    clock: PHASE_INFO[s.phase].clock,
    zones: zoneStates(s),
    emergency: s.emergency,
    alert: s.alert,
    ai: s.ai,
    aiNote: s.aiNote,
    recs: Object.values(s.recs),
    offer: s.offer,
    claims: s.claims,
    participants: s.participants.size,
    help: [...s.participants].filter(([, p]) => p.help).map(([pid, p]) => ({ pid, zoneId: p.zoneId, ...p.help!, point: helpFor(p.zoneId).point })),
    results: results(s),
    log: s.log,
    publicUrl,
  }
}
