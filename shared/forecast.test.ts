import { expect, test } from 'vitest'
import { attraction, linear, nextHourBand, scheduleForecast } from './forecast'
import { AREAS, DAY, PERSONAS, SCENARIOS } from './world'

const mix = PERSONAS.map((p) => p.share)
const sc = SCENARIOS[0] // Galaxia: ora de vârf din Arena începe la 22:30
const arena = AREAS.findIndex((a) => a.id === 'arena')
const stepOf = (min: number) => (min - DAY.startMin) / DAY.stepMin

test('prognoza liniară prelungește tendința ultimelor 10 minute și nu coboară sub zero', () => {
  expect(linear(50, 40, 4)).toBe(70)
  expect(linear(10, 40, 4)).toBe(0)
})

test('atracția pe zone însumează 1 și crește la Arena când începe concertul', () => {
  const rock = SCENARIOS[2].events // Rock Days începe la 18:00 în Arena; restul programului abia la 22:00
  const before = attraction(rock, 17 * 60, mix)
  const during = attraction(rock, 18 * 60 + 15, mix)
  expect(before.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9)
  expect(during[arena]).toBeGreaterThan(before[arena])
})

test('o scenă cu bilet atrage doar cât biletele vândute, iar prognoza nu trece de 110% din capacitate', () => {
  const beraria = AREAS.findIndex((a) => a.id === 'beraria')
  const min = 22 * 60 + 30 // Iuly Neamțu cântă, bilet pentru 6% din public
  const free = sc.events.map(({ ticketShare: _, ...e }) => e)
  expect(attraction(sc.events, min, mix)[beraria]).toBeLessThan(attraction(free, min, mix)[beraria])
  const f = scheduleForecast(free, mix, 200)
  expect(f.predict(stepOf(21 * 60 + 30), beraria, 80_000, 3000, 1000, 12)).toBeLessThanOrEqual(AREAS[beraria].cap * 1.1)
})

test('prognoza pe program: la orizont 0 e valoarea de acum, iar fără tendință urcă doar dacă programul aduce lume', () => {
  const f = scheduleForecast(sc.events, mix, 200)
  const t = stepOf(22 * 60)
  expect(f.predict(t, arena, 50_000, 5000, 5000, 0)).toBe(5000)
  expect(f.predict(t, arena, 50_000, 5000, 5000, 12)).toBeGreaterThan(5000)
})

test('banda „Următoarea oră”: doar zone încă sub 85%, în ora următoare, cele mai apropiate primele', () => {
  // o zi inventată: Arena urcă spre 95%, restul stau la 40%
  const seen = Array.from({ length: 40 }, (_, t) => AREAS.map((a, z) => (z === arena ? a.cap * Math.min(0.95, 0.4 + t * 0.02) : a.cap * 0.4)))
  const total = seen.map((r) => r.reduce((x, y) => x + y, 0))
  const band = nextHourBand(seen, total, sc.events, mix)
  band.forEach((rows, t) => {
    for (const r of rows) {
      expect(seen[t][r.z]).toBeLessThan(AREAS[r.z].cap * 0.85)
      expect(r.h).toBeGreaterThanOrEqual(1)
      expect(r.h).toBeLessThanOrEqual(12)
    }
    rows.slice(1).forEach((r, i) => expect(r.h).toBeGreaterThanOrEqual(rows[i].h))
  })
  expect(band.some((rows) => rows.some((r) => r.z === arena))).toBe(true)
})
