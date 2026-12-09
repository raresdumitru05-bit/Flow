// Estimatorul: din măsurătorile senzorilor (shared/sensors.ts) face, pe fiecare zonă, o estimare cu interval.
// 1. Combină sursele zonei, ponderate cu inversul varianței: o sursă de două ori mai precisă cântărește de patru ori mai mult.
// 2. Netezește în timp cu un filtru Kalman pe o singură variabilă: între doi pași zona se poate schimba cu ~Q_REL, iar o
//    măsurătoare nouă trage estimarea cu atât mai tare cu cât e mai sigură decât ea. O măsurătoare exactă o înlocuiește.
// 3. Aduce suma pe zone la totalul exact de la porți; diferența se împarte după varianță, deci zonele sigure se mișcă puțin.
// Wi-Fi-ul se calibrează la fiecare pas din același total, iar aplicația dă doar proporția pe zone.
import { SENSORS, type Obs, type SourceId } from './sensors'

export interface ZoneEstimate {
  estimate: number
  /** Intervalul de 95% (±1,96 abateri standard). */
  low: number
  high: number
  sources: SourceId[]
  /** Vârsta celei mai vechi surse folosite. */
  ageSec: number
}

/** Cât se poate schimba o zonă într-un pas de 5 minute: o abatere standard, relativ, socotită la minimum 100 de oameni. Ipoteză. */
const Q_REL = 0.2
const Q_FLOOR = 100
/** Cât de repede urmează rata de cumpărare a caselor estimarea zonei (medie exponențială). Ipoteză. */
const RATE_ALPHA = 0.2
const Z95 = 1.96

export function createEstimator(zones: number) {
  const x = new Float64Array(zones)
  const P = new Float64Array(zones).fill(1e12) // la început nu știm nimic
  const rate = new Float64Array(zones) // tranzacții pe om și pas, pentru case; 0 = încă necalibrată

  return (total: number, obs: Obs[]): ZoneEstimate[] => {
    let wifiSum = 0
    let appSum = 0
    for (const o of obs) {
      if (o.source === 'wifi') wifiSum += o.value
      if (o.source === 'aplicatie') appSum += o.value
    }
    const byZone: { v: number; sigma: number; source: SourceId }[][] = Array.from({ length: zones }, () => [])
    for (const o of obs) {
      const v =
        o.source === 'wifi'
          ? (o.value * total) / wifiSum
          : o.source === 'aplicatie'
            ? (o.value * total) / appSum
            : o.source === 'case'
              ? o.value / rate[o.zone]
              : o.value
      if (Number.isFinite(v)) byZone[o.zone].push({ v, sigma: o.sigma, source: o.source })
    }

    for (let a = 0; a < zones; a++) {
      P[a] += (Q_REL * Math.max(x[a], Q_FLOOR)) ** 2
      const m = byZone[a]
      if (!m.length) continue
      const exact = m.filter((o) => o.sigma === 0)
      let z = 0
      let R = 0
      if (exact.length) z = exact.reduce((t, o) => t + o.v, 0) / exact.length
      else {
        let w = 0
        let scale = 0
        for (const o of m) {
          w += 1 / o.sigma ** 2
          z += o.v / o.sigma ** 2
          scale += o.v / m.length
        }
        z /= w
        R = scale ** 2 / w // erorile sunt relative, deci le socotim la mărimea comună a zonei
      }
      const K = R === 0 ? 1 : P[a] / (P[a] + R)
      x[a] += K * (z - x[a])
      P[a] *= 1 - K
    }

    // suma pe zone = totalul de la porți; o zonă care ar ieși negativă rămâne la 0, iar restul se reîmparte
    const open = Array.from(P, (p) => p > 0)
    const spAll = P.reduce((t, p) => t + p, 0)
    for (let clamped = true; clamped; ) {
      clamped = false
      let r = total
      let sp = 0
      for (let a = 0; a < zones; a++) {
        r -= x[a]
        if (open[a]) sp += P[a]
      }
      if (sp === 0) break
      for (let a = 0; a < zones; a++) {
        if (!open[a]) continue
        x[a] += (P[a] / sp) * r
        if (x[a] < 0) {
          x[a] = 0
          open[a] = false
          clamped = true
        }
      }
    }
    if (spAll > 0) for (let a = 0; a < zones; a++) P[a] -= P[a] ** 2 / spAll

    for (const o of obs) {
      if (o.source !== 'case' || x[o.zone] <= 0) continue
      const r = o.value / x[o.zone]
      rate[o.zone] = rate[o.zone] > 0 ? rate[o.zone] + RATE_ALPHA * (r - rate[o.zone]) : r
    }

    return Array.from({ length: zones }, (_, a) => {
      const sd = Math.sqrt(P[a])
      const sources: SourceId[] = ['porti', ...new Set(byZone[a].map((o) => o.source))]
      return {
        estimate: x[a],
        low: Math.max(0, x[a] - Z95 * sd),
        high: x[a] + Z95 * sd,
        sources,
        ageSec: Math.max(...sources.map((s) => SENSORS[s].ageSec)),
      }
    })
  }
}
