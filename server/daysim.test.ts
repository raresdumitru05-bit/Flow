import { expect, test } from 'vitest'
import { ALL_SCENARIOS, AREAS, DAY, DAYS, ENTRY, HEADLINER, PERSONAS, REALISM, SCENARIOS, STYLES, STYLE_LIST, VENUES, WAIT, capFromM2, eventPull, walkSpeed } from '../shared/world'
import { nextStatus } from '../shared/rules'
import { DEFAULT_CONFIG, FORECAST_RULES, clampConfig, compareDays, runAll, runDay } from './daysim'

// Public mic, ca testele să ruleze repede; regulile sunt aceleași la orice mărime.
const cfg = { ...DEFAULT_CONFIG, people: 6000 }
const sc = SCENARIOS[0]
const base = runDay(sc, { flow: false, deals: false }, cfg)
const flow = runDay(sc, { flow: true, deals: true }, cfg)

test('aceeași configurație dă același rezultat', () => {
  expect(runDay(sc, { flow: false, deals: false }, cfg).kpi).toEqual(base.kpi)
})

test('cu adopție 0, ziua „cu FLOW” este identică cu perechea ei „fără”', () => {
  const zero = runDay(sc, { flow: true, deals: true }, { ...cfg, adoption: 0 })
  expect({ ...zero.kpi, alerts: 0 }).toEqual(base.kpi)
  expect(zero.areaSeries).toEqual(base.areaSeries)
})

test('nimeni nu apare din senin: în fiecare pas, oamenii din zone sunt cel mult publicul zilei', () => {
  for (const row of flow.areaSeries) expect(row.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(cfg.people)
  expect(Math.max(...flow.areaSeries.map((r) => r.reduce((a, b) => a + b, 0)))).toBe(flow.kpi.peakPresent)
})

test('nimeni nu cheltuie peste buget', () => {
  flow.byPersona.forEach((p, i) => expect(p.avgSpend).toBeLessThanOrEqual(PERSONAS[i].budget * 1.4))
})

test('ofertele există doar cu FLOW și cu oferte pornite', () => {
  expect(base.kpi.dealsRedeemed).toBe(0)
  expect(runDay(sc, { flow: true, deals: false }, cfg).kpi.dealsRedeemed).toBe(0)
  // cele trei sume sunt rotunjite separat, deci pot diferi cu un leu
  expect(Math.abs(flow.kpi.discountCost - (flow.kpi.gross - flow.kpi.revenue))).toBeLessThanOrEqual(2)
})

test('comparația pune fiecare rând la plusuri sau la minusuri', () => {
  const c = compareDays(base, flow, runDay(sc, { flow: true, deals: false }, cfg))
  expect(c.plus.every((i) => i.good)).toBe(true)
  expect(c.minus.every((i) => !i.good)).toBe(true)
})

test('configurația din browser este adusă în limite', () => {
  const c = clampConfig({ people: 9e9, adoption: -3, discount: 7, seed: NaN, mix: [0, 0, 0, 0, 0, 0], estimator: 'oracol', sensorNoise: 9 } as never)
  expect(c).toMatchObject({ people: 150_000, adoption: 0, discount: 0.5, seed: DEFAULT_CONFIG.seed, mix: DEFAULT_CONFIG.mix })
  expect(c).toMatchObject({ estimator: DEFAULT_CONFIG.estimator, sensorNoise: 2 })
  expect(clampConfig({ estimator: 'adevar' }).estimator).toBe('adevar')
  expect(clampConfig({ exitShare: 3, exitLaneM: 0, stayAccept: 0.9 })).toMatchObject({ exitShare: 1, exitLaneM: 1, stayAccept: 0.4 })
  expect(clampConfig({ offers: 'tombola', jackpotUplift: 9, prizeCost: -1, prizesPerDay: 1e9 } as never)).toMatchObject({
    offers: 'reducere',
    jackpotUplift: 2,
    prizeCost: 0,
    prizesPerDay: 20_000,
  })
})

test('cu senzori fără zgomot, ziua pe senzori este identică cu ziua pe adevăr', () => {
  const truth = runDay(sc, { flow: true, deals: true }, { ...cfg, estimator: 'adevar' })
  const sensors = runDay(sc, { flow: true, deals: true }, { ...cfg, estimator: 'senzori', sensorNoise: 0 })
  expect(sensors.kpi).toEqual(truth.kpi)
  expect(sensors.areaSeries).toEqual(truth.areaSeries)
  expect(sensors.alerts).toEqual(truth.alerts)
  expect(sensors.est!.precision).toMatchObject({ mape: 0, coverage: 100, falseAlerts: 0, missedAlerts: 0 })
  expect(truth.est).toBeUndefined()
})

test('estimarea există doar în zilele cu FLOW pe senzori, iar suma ei este totalul de la porți', () => {
  expect(base.est).toBeUndefined()
  flow.est!.series.forEach((row, s) => {
    const total = flow.areaSeries[s].reduce((a, b) => a + b, 0)
    // fiecare zonă e rotunjită separat, deci suma poate diferi cu cel mult o jumătate de om pe zonă
    expect(Math.abs(row.reduce((t, z) => t + z[0], 0) - total)).toBeLessThanOrEqual(row.length / 2)
  })
})

test('alertele anunță cel mult câți cere planul, iar cei care urmează sunt cel mult cei anunțați', () => {
  const full = runDay(sc, { flow: true, deals: true }, DEFAULT_CONFIG)
  expect(full.alerts.some((a) => a.notified > 0)).toBe(true)
  for (const a of full.alerts) {
    expect(a.notified).toBeLessThanOrEqual(a.plan.notify)
    expect(a.followers).toBeLessThanOrEqual(a.notified)
    expect(a.plan.split.map((z) => z.id)).not.toContain(a.areaIndex)
  }
  expect(full.dosing!.followers).toBe(full.alerts.reduce((t, a) => t + a.followers, 0))
  expect(full.dosing!.moved).toBeGreaterThan(0)
  expect(full.dosing!.moved).toBeLessThanOrEqual(full.dosing!.followers)
  // sugestiile merg doar spre zone care atrag pe cineva în acel moment (o scenă fără eveniment nu atrage)
  for (const a of full.alerts)
    for (const z of a.plan.split) {
      const min = DAY.startMin + a.step * DAY.stepMin
      expect(VENUES.some((v) => v.area === z.id && (v.cat !== 'scena' || eventPull(sc.events, v.name, min) > 0))).toBe(true)
    }
  expect(base.dosing).toBeUndefined()
}, 30_000)

test('ziua de bază este înghețată: zilele 1–3 dau aceleași vânzări ca înainte', () => {
  const revenue = SCENARIOS.map((s) => runDay(s, { flow: false, deals: false }, DEFAULT_CONFIG).kpi.revenue)
  // 10.12: cu REALISM și STYLES (shared/world.ts) baza s-a schimbat și s-a re-înghețat; fără ele, rămâne exact cea de pe 8.12
  const frozen = !REALISM ? [11_289_233, 12_921_379, 11_656_639] : STYLES ? [10_623_499, 12_018_002, 10_979_799] : [10_835_312, 12_141_731, 11_177_255]
  expect(revenue).toEqual(frozen)
  // ziua 7 (seara cu headliner, P1-1) are baza ei, calibrată o dată pe 8.12 și înghețată
  expect(runDay(HEADLINER, { flow: false, deals: false }, DEFAULT_CONFIG).kpi.revenue).toBe(!REALISM ? 11_174_820 : STYLES ? 10_506_432 : 10_716_615)
}, 30_000)

test('ieșirea (P1-1): valul doar în seara cu headliner, coada se golește, iar cu adopție 0 ziua 8 e identică cu ziua 7', () => {
  const b = runDay(HEADLINER, { flow: false, deals: false }, DEFAULT_CONFIG)
  const zero = runDay(HEADLINER, { flow: true, deals: true }, { ...DEFAULT_CONFIG, adoption: 0 })
  expect(b.exit.wave!.leavers).toBeGreaterThan(0)
  expect(base.exit.wave).toBeUndefined()
  expect({ ...zero.kpi, alerts: 0 }).toEqual(b.kpi)
  expect(zero.exit.queue).toEqual(b.exit.queue)
  expect(zero.exit.stay.offered).toBe(0)
  // o poartă nu scoate mai mult decât capacitatea ei într-un pas, iar la final coada e goală
  const cap = b.exit.capPerMin * DAY.stepMin
  b.exit.queue.forEach((row, t) => t > 0 && row.forEach((q, g) => expect(q).toBeGreaterThanOrEqual(b.exit.queue[t - 1][g] - cap - 1)))
  expect(b.exit.queue[b.exit.queue.length - 1]).toEqual([0, 0])
  // cu porți foarte înguste, FLOW propune „mai stai”; acceptă cel mult cei cărora li s-a propus
  const narrow = runDay(HEADLINER, { flow: true, deals: true }, { ...DEFAULT_CONFIG, exitLaneM: 1 })
  expect(narrow.exit.stay.offered).toBeGreaterThan(0)
  expect(narrow.exit.stay.accepted).toBeLessThanOrEqual(narrow.exit.stay.offered)
}, 60_000)

test('Jackpot (P1-3): preț întreg, premii cel mult cât plafonul, iar cu adopție 0 ziua e identică cu cea fără FLOW', () => {
  const j = runDay(sc, { flow: true, deals: true, jackpot: true }, { ...DEFAULT_CONFIG, prizesPerDay: 300 })
  expect(j.jackpot).toBe(true)
  expect(j.kpi.discountCost).toBe(0)
  expect(j.kpi.prizes).toBe(300) // la mărime reală, plafonul se atinge
  expect(j.kpi.prizeCost).toBe(300 * DEFAULT_CONFIG.prizeCost)
  const zero = runDay(sc, { flow: true, deals: true, jackpot: true }, { ...DEFAULT_CONFIG, adoption: 0 })
  const b = runDay(sc, { flow: false, deals: false }, DEFAULT_CONFIG)
  expect({ ...zero.kpi, alerts: 0 }).toEqual(b.kpi)
  // ziua cu reduceri nu se schimbă din cauza Jackpot
  expect(runDay(sc, { flow: true, deals: true }, DEFAULT_CONFIG).kpi.prizes).toBe(0)
}, 30_000)

test('timpii de așteptare (P1-2): doar în zilele cu FLOW, la mâncare și cafenele, între timpul de servire și „peste 30 de minute”', () => {
  expect(base.waits).toBeUndefined()
  const w = flow.waits!
  expect(w.venues.every((id) => WAIT.cats.includes(VENUES[id].cat))).toBe(true)
  expect(w.series).toHaveLength(flow.areaSeries.length)
  for (const row of w.series) for (const m of row) expect(m >= WAIT.serviceMin && m <= WAIT.maxMin + 1 && Number.isInteger(m)).toBe(true)
  // la mărime reală, unele standuri au coadă
  const full = runDay(sc, { flow: true, deals: true }, DEFAULT_CONFIG)
  expect(full.waits!.series.some((row) => row.some((m) => m > WAIT.serviceMin))).toBe(true)
}, 30_000)

test('prognoza (P0-3) se măsoară doar în ziua fără FLOW, iar avansul unei alerte stă în cele 30 de minute dinainte', () => {
  const b = runDay(sc, { flow: false, deals: false }, DEFAULT_CONFIG)
  const f = runDay(sc, { flow: true, deals: true }, DEFAULT_CONFIG)
  expect(f.forecast).toBeUndefined()
  const x = b.forecast!
  expect(x.crossings).toBeGreaterThan(0)
  expect(b.kpi.crossings).toBe(x.crossings) // aceeași definiție a trecerii în raport și în măsurarea prognozei
  expect(x.rules).toHaveLength(FORECAST_RULES.length)
  for (const r of x.rules) {
    expect(r.missed).toBeLessThanOrEqual(x.crossings)
    expect(r.falseAlerts).toBeLessThanOrEqual(r.alerts)
    if (r.missed < x.crossings) expect(r.lead).toBeGreaterThanOrEqual(5)
    expect(r.lead).toBeLessThanOrEqual(30)
  }
  // ora din alertă e în pași de 5 minute, în orizontul prognozei; null când prognoza nu mai trecea de 85% în 15 minute la aprobare
  expect(f.alerts.length).toBeGreaterThan(0)
  for (const a of f.alerts)
    if (a.etaMin !== null) {
      expect(a.etaMin % DAY.stepMin).toBe(0)
      expect(a.etaMin).toBeLessThanOrEqual(15)
    }
}, 30_000)

test('la mărime reală apar alerte și oferte, iar identitatea cu adopție 0 se păstrează', () => {
  const full = DEFAULT_CONFIG
  const b = runDay(sc, { flow: false, deals: false }, full)
  const f = runDay(sc, { flow: true, deals: true }, full)
  const zero = runDay(sc, { flow: true, deals: true }, { ...full, adoption: 0 })
  expect(b.areas.some((a) => a.minFoarte > 0)).toBe(true)
  expect(f.kpi.alerts).toBeGreaterThan(0)
  expect(f.kpi.dealsRedeemed).toBeGreaterThan(0)
  expect({ ...zero.kpi, alerts: 0 }).toEqual(b.kpi)
  expect(f.kpi.crowdedPersonMin).toBeLessThan(b.kpi.crowdedPersonMin)
}, 30_000)

test('starea publicată urcă la prag și coboară abia cu 10 puncte sub el', () => {
  const seq = [55, 61, 58, 52, 49, 86, 80, 74, 55, 49]
  const out: string[] = []
  seq.reduce((prev, d) => (out.push(nextStatus(prev, d, 10)), out[out.length - 1] as typeof prev), 'liber' as ReturnType<typeof nextStatus>)
  expect(out).toEqual(['liber', 'aglomerat', 'aglomerat', 'aglomerat', 'liber', 'foarte', 'foarte', 'aglomerat', 'aglomerat', 'liber'])
  // cu marja 0 este exact pragul brut
  expect(seq.map((d) => nextStatus('foarte', d, 0))).toEqual(seq.map((d) => (d >= 85 ? 'foarte' : d >= 60 ? 'aglomerat' : 'liber')))
})

test('mai multe rulări: media stă între minim și maxim, iar prima rulare apare înaintea celorlalte', async () => {
  let early = 0
  const run = await runAll({ ...cfg, people: 3000, runs: 3 }, (r) => (early = r.spread[0].runs))
  expect(early).toBe(1)
  expect(run.spread).toHaveLength(ALL_SCENARIOS.length)
  expect(run.days.map((d) => [d.scenario.id, d.flow])).toEqual(DAYS.map((d) => [ALL_SCENARIOS[d.scenario].id, d.flow]))
  expect(run.offers).toHaveLength(ALL_SCENARIOS.length)
  for (const s of [...run.spread, ...run.exit, ...run.offers]) {
    expect(s.runs).toBe(3)
    for (const row of s.rows) {
      expect(row.mean).toBeGreaterThanOrEqual(row.min)
      expect(row.mean).toBeLessThanOrEqual(row.max)
    }
  }
}, 30_000)

// --- 10.12: realismul din planurile festivalurilor reale (REALISM) ---

test('viteza de mers (Weidmann): liberă la densitate mică, scade cu densitatea, nu ajunge la zero', () => {
  expect(walkSpeed(0)).toBe(75)
  expect(walkSpeed(0.1)).toBeCloseTo(75, 0)
  expect(walkSpeed(2)).toBeLessThan(walkSpeed(1))
  expect(walkSpeed(2) / 60).toBeGreaterThan(0.5) // ~0,6 m/s la 2 oameni/m², ca în diagrama Weidmann
  expect(walkSpeed(2) / 60).toBeLessThan(0.75)
  expect(walkSpeed(10)).toBeGreaterThan(0)
})

test.runIf(REALISM)('capacitățile vin din suprafață: 2 oameni/m² utili la scene și Arena', () => {
  const center = AREAS.find((a) => a.id === 'center')!
  expect(center.cap).toBe(capFromM2('center', 'scena'))
  expect(AREAS.every((a) => a.cap > 0)).toBe(true)
})

test.runIf(REALISM)('intrarea, cozile și toaletele: socoteli care se închid', () => {
  const r = base.realism!
  // fiecare poartă trece cel mult câți pot benzile ei într-un pas, iar cei intrați plus cei rămași afară sunt tot publicul
  expect(r.entry.perStep).toBe(Math.round((ENTRY.lanesPerGate * ENTRY.perLanePerHour * DAY.stepMin) / 60))
  expect(r.entry.entered + r.entry.neverIn).toBe(cfg.people)
  r.entry.queue.forEach((row, t) => t > 0 && row.forEach((q, g) => expect(q).toBeGreaterThanOrEqual(r.entry.queue[t - 1][g] - r.entry.perStep)))
  expect(r.venues.balked).toBe(base.kpi.lostSales)
  expect(r.venues.joined).toBe(base.kpi.transactions)
  expect(r.toilets.trips).toBeGreaterThan(0)
  expect(r.toilets.avgWaitMin).toBeGreaterThanOrEqual(0)
  expect(r.density).toHaveLength(AREAS.length)
  r.density.forEach((d) => expect(d.peakPerM2).toBeGreaterThanOrEqual(0))
})

test.runIf(REALISM)('drumurile pe alei sunt mai lungi decât linia dreaptă, dar nu absurd (ocol median 1,1–1,6)', async () => {
  const { networkDistances } = await import('../shared/paths')
  const pts = VENUES.map((v): [number, number] => [v.x, v.y])
  const M = networkDistances(pts)
  const ratios: number[] = []
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      const straight = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])
      expect(M[i][j]).toBeGreaterThanOrEqual(straight - 1e-6)
      expect(M[i][j]).toBeCloseTo(M[j][i], 6)
      if (straight > 50) ratios.push(M[i][j] / straight)
    }
  ratios.sort((a, b) => a - b)
  const median = ratios[ratios.length >> 1]
  expect(median).toBeGreaterThan(1.1)
  expect(median).toBeLessThan(1.6)
})

test.runIf(STYLES)('stilurile de decizie (campus-sim): toate apar, economul cheltuie cel mai puțin, cine are răbdare renunță mai rar', () => {
  const st = base.byStyle!
  expect(st).toHaveLength(STYLE_LIST.length)
  expect(st.reduce((t, x) => t + x.people, 0)).toBe(cfg.people)
  st.forEach((x) => expect(x.people).toBeGreaterThan(0))
  const by = Object.fromEntries(st.map((x) => [x.id, x]))
  expect(Math.min(...st.map((x) => x.avgSpend))).toBe(by.econom.avgSpend)
  // „Vrea un produs precis” (răbdare ×1,6) renunță mai rar decât „Grăbitul” (răbdare ×0,6), raportat la câți sunt; pe publicul
  // întreg, în seara cu cele mai multe cozi
  const full = Object.fromEntries(runDay(SCENARIOS[1], { flow: false, deals: false }, DEFAULT_CONFIG).byStyle!.map((x) => [x.id, x]))
  expect(full.grabit.balked).toBeGreaterThan(0)
  expect(full.produs.balked / full.produs.people).toBeLessThan(full.grabit.balked / full.grabit.people)
}, 30_000)
