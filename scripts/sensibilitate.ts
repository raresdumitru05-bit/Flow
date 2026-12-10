// Sensibilitatea efectului FLOW la două ipoteze nemăsurate: câți au aplicația (`adoption`) și câți urmează o sugestie (`followRate`).
// Rulează ziua fără FLOW și ziua cu FLOW și reduceri, pe cele 4 scenarii × `runs` semințe, cu restul setărilor implicite.
// Folosire: npx tsx scripts/sensibilitate.ts   (scrie tabelele în Markdown; ~5–10 min)
// În model, FLOW își planifică alertele cu aceeași rată de urmare cu care oamenii chiar urmează; dacă ar presupune 25% și
// oamenii ar urma mai rar, ar anunța mai puțini decât aici, deci fiecare celulă e o margine de sus pentru rata ei.
import { DEFAULT_CONFIG, runDay, type DayResult } from '../server/daysim'
import { ALL_SCENARIOS } from '../shared/world'

const ADOPTION = [0.1, 0.2, 0.4]
const FOLLOW = [0.05, 0.1, 0.25]
const METRICS: [string, (d: DayResult) => number][] = [
  ['Persoane-minute în „Foarte aglomerat”', (d) => d.kpi.crowdedPersonMin],
  ['Vânzări încasate', (d) => d.kpi.revenue],
  ['Vânzări pierdute la coadă', (d) => d.kpi.lostSales],
  ['Drumuri făcute degeaba', (d) => d.kpi.wastedTrips],
]
const pct = (a: number, b: number) => (a > 0 ? ((b - a) / a) * 100 : 0)
const f1 = (v: number) => (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',')

// cell[metrică][combinație][scenariu] = diferențele pe semințe, în %
const cell = METRICS.map(() => ADOPTION.flatMap(() => FOLLOW.map(() => ALL_SCENARIOS.map(() => [] as number[]))))
for (const [k, sc] of ALL_SCENARIOS.entries())
  for (let r = 0; r < DEFAULT_CONFIG.runs; r++) {
    const seed = DEFAULT_CONFIG.seed + r
    const base = runDay(sc, { flow: false, deals: false }, { ...DEFAULT_CONFIG, seed })
    ADOPTION.forEach((adoption, ai) =>
      FOLLOW.forEach((followRate, fi) => {
        const flow = runDay(sc, { flow: true, deals: true }, { ...DEFAULT_CONFIG, seed, adoption, followRate })
        METRICS.forEach(([, get], m) => cell[m][ai * FOLLOW.length + fi][k].push(pct(get(base), get(flow))))
      }),
    )
    console.error(`${sc.title}: rularea ${r + 1}/${DEFAULT_CONFIG.runs}`)
  }

for (const [m, [label]] of METRICS.entries()) {
  console.log(`\n### ${label}, cu FLOW față de fără FLOW (media pe ${DEFAULT_CONFIG.runs} rulări, între paranteze minim … maxim)\n`)
  console.log(`| Aplicația | Urmează | ${ALL_SCENARIOS.map((s) => s.title).join(' | ')} |`)
  console.log(`|---|---|${ALL_SCENARIOS.map(() => '---').join('|')}|`)
  ADOPTION.forEach((a, ai) =>
    FOLLOW.forEach((f, fi) => {
      const cols = cell[m][ai * FOLLOW.length + fi].map((v) => {
        const mean = v.reduce((x, y) => x + y, 0) / v.length
        return `${f1(mean)}% (${f1(Math.min(...v))} … ${f1(Math.max(...v))})`
      })
      console.log(`| ${a * 100}% | ${f * 100}% | ${cols.join(' | ')} |`)
    }),
  )
}
