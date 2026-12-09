import { expect, test } from 'vitest'
import { HELP, NODE, SEGMENTS, nearestHelp, snap, walk, type Pt } from './paths'
import { FACILITIES } from './mapReal'
import { VENUES } from './world'

test('toate aleile leagă noduri care există', () => {
  for (const [a, b] of SEGMENTS) expect(a && b).toBeTruthy()
})

test('rețeaua este legată: de la poarta 1 se ajunge la capătul oricărei alei', () => {
  for (const [, p] of SEGMENTS) {
    const r = walk(NODE.gate_nv, p)
    const end = r.points[r.points.length - 1]
    expect(Math.hypot(end[0] - p[0], end[1] - p[1])).toBeLessThan(0.001)
  }
})

test('fiecare loc din legendă are o alee aproape (sub 45 m)', () => {
  for (const v of VENUES) expect(snap([v.x, v.y]).d, v.name).toBeLessThan(90)
})

test('drumul pe alei nu e mai scurt decât linia dreaptă și nu sare între alei', () => {
  const pairs: [Pt, Pt][] = [
    [NODE.gate_nv, NODE.gate_se],
    [NODE.center, NODE.arena],
    [NODE.beer, NODE.hype],
  ]
  for (const [a, b] of pairs) {
    const r = walk(a, b)
    expect(r.length).toBeGreaterThanOrEqual(Math.hypot(a[0] - b[0], a[1] - b[1]) - 0.001)
    // fiecare bucată de drum stă pe o alee
    for (let i = 1; i < r.points.length; i++) {
      const m: Pt = [(r.points[i - 1][0] + r.points[i][0]) / 2, (r.points[i - 1][1] + r.points[i][1]) / 2]
      expect(snap(m).d).toBeLessThan(0.001)
    }
  }
})

test('punctele de ajutor sunt la pozițiile reale; cel mai apropiat: cortul medical lângă Beer Garden, punctul medical lângă poarta 2', () => {
  for (const h of HELP) expect(FACILITIES.some((f) => f.at === h.at)).toBe(true)
  expect(nearestHelp(NODE.beer).name).toBe('Cort medical')
  expect(nearestHelp(NODE.gate_se).name).toBe('Punct medical')
})
