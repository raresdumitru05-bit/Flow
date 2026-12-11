// Pe Vercel nu există serverul Node: rularea cu setările implicite se calculează la build (~1,5 min)
// și se servește ca fișiere statice, pe aceleași adrese ca serverul (rewrites în vercel.json).
import { mkdirSync, writeFileSync } from 'node:fs'
import { DEFAULT_CONFIG, runAll } from '../server/daysim'

const run = await runAll(DEFAULT_CONFIG)
mkdirSync('dist/sim', { recursive: true })
writeFileSync('dist/sim/run.json', JSON.stringify(run))
// runId nenul: HUD-ul cere rularea doar dacă are un id; livePort 0 = fără demo live aici
writeFileSync('dist/sim/status.json', JSON.stringify({ busy: false, runId: Date.now(), defaults: DEFAULT_CONFIG, livePort: 0, static: true }))
console.log(`[FLOW] Rularea implicită pentru Vercel: ${run.tookMs} ms, ${run.days.length} zile.`)
