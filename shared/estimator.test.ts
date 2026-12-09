import { expect, test } from 'vitest'
import { createEstimator } from './estimator'
import { observe } from './sensors'
import { AREAS } from './world'

// O zi inventată: zonele se umplu și se golesc; standurile vând proporțional cu oamenii.
const truthAt = (s: number) => {
  const people = AREAS.map((a, i) => Math.round(a.cap * 0.7 * Math.sin(((s + i * 3) / 60) * Math.PI) ** 2))
  return {
    people,
    total: people.reduce((t, n) => t + n, 0),
    tx: people.map((n) => n * 0.02),
    txCap: AREAS.map(() => 300),
  }
}

test('cu zgomot 0, estimarea este adevărul', () => {
  const est = createEstimator(AREAS.length)
  for (let s = 0; s < 40; s++) {
    const t = truthAt(s)
    est(t.total, observe(t, 7, s, 0, 0.4)).forEach((z, a) => expect(Math.round(z.estimate)).toBe(t.people[a]))
  }
})

test('suma estimărilor este totalul de la porți, iar nicio zonă nu e negativă', () => {
  const est = createEstimator(AREAS.length)
  for (let s = 0; s < 60; s++) {
    const t = truthAt(s)
    const out = est(t.total, observe(t, 7, s, 1, 0.4))
    expect(out.reduce((x, z) => x + z.estimate, 0)).toBeCloseTo(t.total, 6)
    for (const z of out) {
      expect(z.estimate).toBeGreaterThanOrEqual(0)
      expect(z.low).toBeLessThanOrEqual(z.estimate)
      expect(z.high).toBeGreaterThanOrEqual(z.estimate)
      expect(z.sources[0]).toBe('porti')
    }
  }
})
