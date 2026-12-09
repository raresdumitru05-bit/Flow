import { expect, test } from 'vitest'
import { fruinOf, planRedirect, redirectSummary } from './rules'
import { AREAS, AREA_M2 } from './world'

const free = [
  { id: 'a', room: 3000, dist: 100 },
  { id: 'b', room: 2000, dist: 200 },
  { id: 'c', room: 1000, dist: 300 },
  { id: 'd', room: 9000, dist: 900 }, // prea departe: intră doar cele mai apropiate 3
  { id: 'e', room: 0, dist: 50 }, // fără loc
]
const base = { cap: 10_000, target: 85, followRate: 0.25, reachable: 4000, free }

test('nu mută pe nimeni când și acum, și prognoza sunt sub țintă', () => {
  const p = planRedirect({ ...base, now: 8000, forecast: 8400 })
  expect(p).toEqual({ move: 0, notify: 0, capped: null, split: [] })
  expect(redirectSummary(p, String, 85)).toContain('nu trimitem')
})

test('mută cât trece de țintă, din cea mai mare dintre acum și prognoză, și anunță de 4 ori mai mulți', () => {
  const p = planRedirect({ ...base, now: 9000, forecast: 8000 })
  expect(p.move).toBe(501) // 9.000 − 8.500, plus unul ca să ajungă sub prag
  expect(p.notify).toBe(2004)
  expect(p.capped).toBeNull()
})

test('împarte pe cele mai apropiate 3 zone cu loc, proporțional cu locul, fără să umple vreuna', () => {
  const p = planRedirect({ ...base, now: 9000, forecast: 9000 })
  expect(p.split.map((z) => z.id)).toEqual(['a', 'b', 'c'])
  expect(p.split.reduce((t, z) => t + z.share, 0)).toBeCloseTo(1, 9)
  expect(p.split[0].share).toBeCloseTo(0.5, 9)
  for (const z of p.split) expect(p.notify * base.followRate * z.share).toBeLessThanOrEqual(free.find((f) => f.id === z.id)!.room)
})

test('plafonul: cei cu aplicația din zonă și locul liber din jur', () => {
  const app = planRedirect({ ...base, now: 12_000, forecast: 12_000, reachable: 3000 })
  expect(app).toMatchObject({ notify: 3000, capped: 'aplicatie' })
  const room = planRedirect({ ...base, now: 12_000, forecast: 12_000, reachable: 99_999, free: [{ id: 'a', room: 500, dist: 1 }, { id: 'b', room: 500, dist: 2 }] })
  expect(room).toMatchObject({ notify: 4000, capped: 'loc' })
  expect(planRedirect({ ...base, now: 9000, forecast: 9000, free: [] })).toMatchObject({ notify: 0, split: [] })
})

test('nivelurile Fruin: A sub 0,31 oameni/m², F de la 2,17 în sus', () => {
  expect([0.2, 0.31, 0.5, 1, 1.5, 2.17, 4].map(fruinOf)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'F'])
})

test('fiecare zonă are suprafața reală pentru densitate', () => {
  expect(AREAS.every((a) => AREA_M2[a.id] > 0)).toBe(true)
})

test('textul planului nu afișează zone cu 0%', () => {
  const text = redirectSummary({ move: 100, notify: 400, capped: null, split: [{ id: 'a', share: 0.997 }, { id: 'b', share: 0.003 }] }, (id) => id, 85)
  expect(text).toContain('a 100%')
  expect(text).not.toContain('0%,')
  expect(text).not.toContain('b ')
})
