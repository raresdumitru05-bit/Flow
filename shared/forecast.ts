// Prognoza aglomerației pe zone (P0-3), pe oamenii pe care îi vede FLOW (estimarea din senzori). Două metode:
// - liniară: tendința ultimelor 10 minute, prelungită; pe ea pornesc alertele, la 15 minute (echipa a ales liniara pe 8.12, apoi
//   15 minute în loc de 20, după măsurare: design/p0-3-reparatii.md);
// - pe program: aceeași tendință, care se stinge în timp, plus atracția evenimentelor care încep sau se termină în orizont.
// Ipoteze, fixate înainte de măsurare: TAU și rata de învățare LEARN. Din runda de reparații (design/p0-3-reparatii.md, R2):
// atracția unui loc cu bilet se înmulțește cu ponderea biletelor vândute (se știe câte, nu cine le are), iar prognoza pe program
// nu trece de 110% din capacitate (în model, zona e „plină” la 110%).
import { THRESHOLDS } from './rules'
import { AREAS, COMMERCE, DAY, PERSONAS, VENUES, venueWeight, type SimEventDef } from './world'

/** Alertele se uită 3 pași de 5 minute înainte: 15 minute. */
export const ALERT_HORIZON = 3
/** Orizonturile din raport și din banda „Următoarea oră”: 15, 30 și 60 de minute, în pași. */
export const HORIZONS = [3, 6, 12]
const TAU = 8 // în câți pași se stinge tendința (~40 de minute)
const LEARN = 0.2
const FULL = 1.1

/** Prognoza liniară, `h` pași înainte, din valoarea de acum și cea de acum doi pași. */
export const linear = (now: number, before2: number, h: number) => Math.max(0, now + ((now - before2) / 2) * h)

/** Ce parte din atracția stațiunii are fiecare zonă la minutul dat: aceleași gusturi și program ca alegerile din model,
 *  ponderate cu cât stă omul la fiecare loc și, la scenele cu bilet, cu ponderea biletelor vândute. */
export function attraction(events: SimEventDef[], min: number, mix: number[]): number[] {
  const total = mix.reduce((a, b) => a + b, 0)
  const a = AREAS.map(() => 0)
  for (const v of VENUES) {
    const [d0, d1] = COMMERCE[v.cat].dwell
    const tickets = v.cat === 'scena' ? (events.find((e) => e.venue === v.name && e.ticketShare)?.ticketShare ?? 1) : 1
    for (let p = 0; p < PERSONAS.length; p++)
      a[v.area] += (mix[p] / total) * venueWeight(PERSONAS[p], v, events, min) * tickets * ((d0 + d1) / 2)
  }
  const sum = a.reduce((x, y) => x + y, 0)
  return a.map((x) => (sum ? x / sum : 0))
}

/** Prognoza pe program pentru o zi. `learn` se cheamă o dată pe pas, cu estimarea nouă; `predict` dă oamenii din zonă peste `h` pași.
 *  Fiecare zonă învață cât de tare o umple atracția ei, față de totalul de la porți (zonele cu porți sau cozi nu se umplu „după gust”). */
export function scheduleForecast(events: SimEventDef[], mix: number[], steps: number) {
  const S = Array.from({ length: steps + HORIZONS[HORIZONS.length - 1] + 1 }, (_, s) => attraction(events, DAY.startMin + s * DAY.stepMin, mix))
  const c = AREAS.map(() => 1)
  return {
    learn(t: number, total: number, est: ArrayLike<number>) {
      for (let z = 0; z < AREAS.length; z++) {
        const g = total * S[t][z]
        if (g > 50 && est[z] > 50) c[z] += LEARN * (est[z] / g - c[z])
      }
    },
    predict(t: number, z: number, total: number, now: number, before2: number, h: number) {
      const fade = 1 - Math.exp(-h / TAU)
      const p = now + ((now - before2) / 2) * TAU * fade + c[z] * total * (S[t + h][z] - S[t][z]) * fade
      return Math.min(AREAS[z].cap * FULL, Math.max(0, p))
    },
  }
}

/** Banda „Următoarea oră” a Operatorului, pentru fiecare pas al zilei: zonele încă sub 85% care, după prognoza pe program,
 *  trec de 85% în ora următoare, cu câți pași până atunci (cele mai apropiate primele). `seen` = oamenii pe zone pe care îi vede
 *  FLOW, pe pași; `total` = totalul de la porți. Cu `limitPct` = 60, aceleași treceri pentru „Aglomerat” (punctul de întâlnire). */
export function nextHourBand(
  seen: ArrayLike<number>[],
  total: number[],
  events: SimEventDef[],
  mix: number[],
  limitPct: number = THRESHOLDS.foarte,
): { z: number; h: number }[][] {
  const H = HORIZONS[HORIZONS.length - 1]
  const f = scheduleForecast(events, mix, seen.length)
  return seen.map((now, t) => {
    f.learn(t, total[t], now)
    const out: { z: number; h: number }[] = []
    AREAS.forEach((a, z) => {
      const lim = (a.cap * limitPct) / 100
      if (now[z] >= lim) return
      const before2 = t >= 2 ? seen[t - 2][z] : 0
      for (let h = 1; h <= H; h++)
        if (f.predict(t, z, total[t], now[z], before2, h) >= lim) {
          out.push({ z, h })
          return
        }
    })
    return out.sort((x, y) => x.h - y.h)
  })
}
