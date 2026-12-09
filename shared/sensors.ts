// Senzorii SIMULAȚI ai stratului de date: primesc adevărul unui pas din model și întorc ce ar măsura fiecare sursă.
// Toate valorile din SENSORS sunt IPOTEZE de prototip, nu specificații de echipamente și nici date NIBIRU.
import { rnd } from './rnd'
import { AREAS } from './world'

export type SourceId = 'porti' | 'rfid' | 'camere' | 'wifi' | 'aplicatie' | 'case'
export const SOURCE_IDS: SourceId[] = ['porti', 'rfid', 'camere', 'wifi', 'aplicatie', 'case']

export const SENSORS = {
  /** Intrările și ieșirile la cele două porți de acces, numărate exact: diferența lor este totalul din stațiune. */
  porti: { label: 'porți', ageSec: 5 },
  /** Porți RFID la intrarea în zone mari, cu numărătoare exactă. Opționale (ipoteză): oprite implicit; pentru Arena și
   *  Central Stage, zones: ['arena', 'center']. */
  rfid: { label: 'RFID', ageSec: 5, zones: [] as string[] },
  /** Camere care numără pe loc (din cameră pleacă doar numărul), ±8%. Ipoteză. */
  camere: { label: 'camere', ageSec: 10, noise: 0.08, zones: ['arena', 'center', 'food_central'] },
  /** Dispozitive Wi-Fi detectate = oameni × factor, ±25% de la un pas la altul și ±10% fix pe zonă și zi. Ipoteze. */
  wifi: { label: 'Wi-Fi', ageSec: 60, factor: 0.7, noise: 0.25, zoneNoise: 0.1 },
  /** Eșantionul opt-in din aplicație: ce parte din public își trimite zona (cel mult cât adopția). Ipoteză; presupus
   *  reprezentativ, deși în realitate cei cu aplicația sunt chiar cei dirijați. */
  aplicatie: { label: 'aplicație', ageSec: 120, share: 0.15 },
  /** Tranzacțiile cashless pe zonă, transformate în oameni cu o rată calibrată din mers. ±40%: nesigură este conversia,
   *  nu numărarea. Nu se folosesc când standurile zonei sunt aproape pline (≥90% din ritmul de servire). Ipoteze. */
  case: { label: 'case', ageSec: 60, sigma: 0.4, saturated: 0.9 },
}

/** Adevărul unui pas, pe zone. */
export interface Truth {
  people: ArrayLike<number>
  /** Intrările minus ieșirile de la porțile de acces: totalul exact din stațiune. */
  total: number
  /** Tranzacțiile din pasul trecut și câte puteau servi standurile zonei. */
  tx: ArrayLike<number>
  txCap: ArrayLike<number>
}

/** O măsurătoare pe o zonă. `value` înseamnă oameni (rfid, camere), dispozitive (wifi), oameni din eșantion (aplicatie)
 *  sau tranzacții (case); `sigma` este eroarea relativă (o abatere standard) a oamenilor deduși din ea; 0 = exactă. */
export interface Obs {
  zone: number
  source: SourceId
  value: number
  sigma: number
}

const SALT = 0x5e45 // zarurile senzorilor sunt separate de ale oamenilor
const SQRT3 = Math.sqrt(3) // zgomotul uniform în ±x are abaterea standard x/√3
const RFID = new Set(SENSORS.rfid.zones)
const CAM = new Set(SENSORS.camere.zones)

/** Ce măsoară sursele la un pas. `noise` înmulțește zgomotul de măsurare (0 = senzori perfecți, 1 = ipotezele de mai sus). */
export function observe(t: Truth, seed: number, step: number, noise: number, adoption: number): Obs[] {
  const s = seed ^ SALT
  const u = (zone: number, k: number) => 2 * rnd(s, zone, step * 8 + k) - 1
  const { camere, wifi } = SENSORS
  const q = Math.min(SENSORS.aplicatie.share, adoption)
  const out: Obs[] = []
  for (let a = 0; a < t.people.length; a++) {
    const n = t.people[a]
    if (RFID.has(AREAS[a].id)) out.push({ zone: a, source: 'rfid', value: n, sigma: 0 })
    if (CAM.has(AREAS[a].id))
      out.push({ zone: a, source: 'camere', value: n * (1 + noise * camere.noise * u(a, 0)), sigma: (noise * camere.noise) / SQRT3 })
    const zoneBias = 1 + noise * wifi.zoneNoise * (2 * rnd(s, a, 1_000_000) - 1) // același pe toată ziua
    out.push({
      zone: a,
      source: 'wifi',
      value: n * wifi.factor * zoneBias * (1 + noise * wifi.noise * u(a, 1)),
      sigma: (noise * Math.hypot(wifi.noise, wifi.zoneNoise)) / SQRT3,
    })
    if (q > 0) {
      const z = u(a, 2) + u(a, 3) + u(a, 4) // aproape normală, abatere standard 1
      const k = Math.max(0, n * q + noise * Math.sqrt(n * q * (1 - q)) * z)
      if (k > 0) out.push({ zone: a, source: 'aplicatie', value: k, sigma: noise * Math.sqrt((1 - q) / k) })
    }
    if (t.tx[a] > 0 && t.tx[a] < SENSORS.case.saturated * t.txCap[a])
      out.push({ zone: a, source: 'case', value: t.tx[a], sigma: SENSORS.case.sigma })
  }
  return out
}
