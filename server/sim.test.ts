import { expect, test } from 'vitest'
import { dealGate, forecast10, statusOf } from '../shared/rules'
import { OPTIONS, ZONES, routeBetween } from '../shared/fixture'
import { ackHelp, arrive, claim, createState, decide, next, opsView, publicView, setEmergency, setHelp, setOffer, tick, type State } from './sim'

const run = (s: State, n: number) => {
  let alerted = false
  for (let i = 0; i < n; i++) alerted = tick(s) || alerted
  return alerted
}
const toAlert = () => {
  const s = createState()
  next(s)
  expect(run(s, 20)).toBe(true)
  return s
}

test('praguri și estimare', () => {
  expect([59, 60, 84, 85].map(statusOf)).toEqual(['liber', 'aglomerat', 'aglomerat', 'foarte'])
  expect(forecast10([62, 64, 66])).toBe(86)
  expect(forecast10([98, 99, 100])).toBe(100)
})

test('oferta: stand liber, participant în afara zonelor foarte aglomerate, fără urgență', () => {
  const ok = { offer: 'active', standStatus: 'liber', myZoneStatus: 'aglomerat', emergency: false } as const
  expect(dealGate(ok).ok).toBe(true)
  expect(dealGate({ ...ok, myZoneStatus: 'foarte' }).ok).toBe(false)
  expect(dealGate({ ...ok, standStatus: 'aglomerat' }).ok).toBe(false)
  expect(dealGate({ ...ok, emergency: true }).ok).toBe(false)
  expect(dealGate({ ...ok, offer: 'off' }).ok).toBe(false)
})

test('alerta apare singură, cu aceleași cifre la fiecare rulare', () => {
  const s = toAlert()
  expect(s.alert!.facts).toMatchObject({ density: 66, slope: 2, forecast10: 86, minutesToEvent: 20 })
  expect(next(s)).toMatch(/Decide/)
})

test('alerta are planul „câți anunțăm”, iar planul rămâne doar la operator', () => {
  const s = toAlert()
  const plan = s.alert!.plan
  // 86% din 10.000 față de ținta de 85%: ~100 de mutat, de 4 ori mai mulți anunțați
  expect(plan.move).toBe(101)
  expect(plan.notify).toBe(404)
  expect(plan.split.length).toBeGreaterThanOrEqual(2)
  expect(plan.split.reduce((t, z) => t + z.share, 0)).toBeCloseTo(1, 9)
  expect(plan.split.map((z) => z.id)).not.toContain('center')
  decide(s, 'approved')
  s.participants.set('p1', { vibe: 'party', zoneId: 'center', followed: false, help: null })
  expect(JSON.stringify(publicView(s, 'p1'))).not.toMatch(/notify|redirecționat|"plan"/)
})

test('participantul nu vede nimic neaprobat', () => {
  const s = toAlert()
  publicView(s, 'p1')!
  s.participants.get('p1')!.vibe = 'party'
  const before = publicView(s, 'p1')!
  expect(before.message).toBeNull()
  expect(before.rec).toBeNull()
  expect(JSON.stringify(before)).not.toMatch(/Iuly|estimare|pp\/min/)
  expect(arrive(s, 'p1', 'rec')).toMatch(/Nu ai/)

  decide(s, 'approved')
  const after = publicView(s, 'p1')!
  expect(after.phase).toBe('redirect')
  expect(after.rec!.option.id).toBe('iuly')
  expect(after.rec!.route.to).toBe('beraria')
})

test('respingerea nu publică nimic și duce zona la „Foarte aglomerat”; fără oferte acolo', () => {
  const s = toAlert()
  decide(s, 'rejected')
  run(s, 20)
  setOffer(s, true)
  const v = publicView(s, 'p1')!
  expect(v.message).toBeNull()
  expect(v.zones.find((z) => z.id === 'center')!.status).toBe('foarte')
  expect(v.deal!.canClaim).toBe(false)
  expect(claim(s, 'p1').error).toMatch(/foarte aglomerată/)
})

test('oferta pornește doar manual, se oprește singură, iar codurile existente rămân', () => {
  const s = toAlert()
  decide(s, 'approved')
  run(s, 10)
  expect(publicView(s, 'p1')!.deal!.canClaim).toBe(false)
  expect(setOffer(s, true)).toBeNull()
  const c = claim(s, 'p1').claim!
  expect(c.code).toMatch(/^ZEST-/)

  next(s)
  run(s, 3) // oprirea vine la câteva secunde după „Pasul următor”
  expect(s.offer.status).toBe('paused_auto')
  expect(claim(s, 'p2').error).toMatch(/s-a oprit/)
  expect(publicView(s, 'p1')!.deal!.claim!.code).toBe(c.code)
  expect(publicView(s, 'p2')!.deal!.claim).toBeNull()
  expect(setOffer(s, true)).toMatch(/nu poate porni/)

  expect(arrive(s, 'p1', 'deal')).toBeNull()
  expect(s.claims[0].scannedAt).toBeTruthy()
  next(s)
  expect(publicView(s, 'p1')!.results).toMatchObject({ peakWith: 80, peakWithout: 91, claimed: 1, scanned: 1 })
})

test('zonele recomandate rămân „Liber” tot scenariul aprobat', () => {
  const s = toAlert()
  decide(s, 'approved')
  for (let i = 0; i < 3; i++) {
    run(s, 30)
    for (const id of ['arena', 'beraria', 'parc', 'planete'] as const) expect(statusOf(s.density[id])).toBe('liber')
    next(s)
  }
})

test('fiecare opțiune are traseu aprobat din Center Stage și fiecare zonă are traseu spre stand', () => {
  for (const o of OPTIONS) if (o.zoneId !== 'center') expect(routeBetween('center', o.zoneId)).not.toBeNull()
  for (const z of ZONES) if (z.id !== 'partners') expect(routeBetween(z.id, 'partners')).not.toBeNull()
  // traseele spre stand din zonele recomandate nu intră în cercul Center Stage
  const c = ZONES.find((z) => z.id === 'center')!
  const distToSegment = (a: number[], b: number[]) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const t = Math.max(0, Math.min(1, ((c.x - a[0]) * dx + (c.y - a[1]) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(a[0] + t * dx - c.x, a[1] + t * dy - c.y)
  }
  for (const from of ['arena', 'beraria', 'parc', 'planete', 'gate'] as const) {
    const pts = routeBetween(from, 'partners')!.points
    for (let i = 1; i < pts.length; i++) expect(distToSegment(pts[i - 1], pts[i])).toBeGreaterThan(c.r)
  }
})

test('cererea de ajutor: ajunge la operator cu zona, nu apare la alți participanți, merge fără aprobare și în modul urgență', () => {
  const s = createState()
  setEmergency(s, true) // nici faza, nici aprobarea, nici „Mod urgență” nu o blochează
  expect(setHelp(s, 'ana-123', true)).toBeNull()
  const mine = publicView(s, 'ana-123')!.me.help!
  expect(mine.ack).toBe(false)
  expect(mine.point).toBe('Help Desk') // cel mai aproape de Center Stage
  expect(mine.route.points.length).toBeGreaterThan(1)
  expect(publicView(s, 'bob-456')!.me.help).toBeNull()
  expect(opsView(s, '').help).toMatchObject([{ pid: 'ana-123', zoneId: 'center', ack: false, point: 'Help Desk' }])
  setHelp(s, 'ana-123', true) // a doua apăsare nu face o a doua cerere
  expect(opsView(s, '').help).toHaveLength(1)
  expect(ackHelp(s, 'ana-123')).toBeNull()
  expect(publicView(s, 'ana-123')!.me.help!.ack).toBe(true)
  setHelp(s, 'ana-123', false)
  expect(opsView(s, '').help).toHaveLength(0)
  expect(ackHelp(s, 'ana-123')).not.toBeNull()
})
